import { Timer } from './timer.js';
import { MatchTimer } from './matchTimer.js';
import fs from 'fs';

const HOME_PATH = 'data/home.json';
const AWAY_PATH = 'data/away.json';

export class GameService {
	constructor(sendEvent, sendWS, rules) {
		this.sendEvent = sendEvent;
		this.sendWS = sendWS;
		this.rules = rules;
		this.homeTeam = JSON.parse(fs.readFileSync(HOME_PATH, 'utf-8'));
		this.awayTeam = JSON.parse(fs.readFileSync(AWAY_PATH, 'utf-8'));
		this.halftimeTimer = new Timer(rules.halftimeDuration ?? 15 * 60 * 1000, (text) => {
			this.sendWS('half', text);
		});

		this.redCardTimers = [];
		this.goalEvents = [];
		this.scoreHome = 0;
		this.scoreAway = 0;
		this.foulsHome = 0;
		this.foulsAway = 0;
		this.periodTransitionTimeout = null;
		this.matchTimer = new MatchTimer(
			rules.periodDuration,
			rules.periods,
			(text) => {
				this.sendWS('game', text);
			},
			(period) => this.handlePeriodEnd(period),
			rules.countUp,
		);
		this.readTeams();
	}

	readTeams() {
		this.teams = [];
		fs.readdirSync('data/teams').forEach((file) => {
			if (file.endsWith('.json')) {
				const team = JSON.parse(fs.readFileSync(`data/teams/${file}`, 'utf-8'));
				this.teams.push(team);
			}
		});
	}

	reset() {
		this.clearPeriodTransition();
		this.homeTeam = JSON.parse(fs.readFileSync(HOME_PATH, 'utf-8'));
		this.awayTeam = JSON.parse(fs.readFileSync(AWAY_PATH, 'utf-8'));
		this.redCardTimers = [];
		this.goalEvents = [];
		this.scoreHome = 0;
		this.scoreAway = 0;
		this.foulsHome = 0;
		this.foulsAway = 0;
		this.matchTimer.resetTimer();
		this.halftimeTimer.resetTimer();
	}

	reloadTeamFiles() {
		const newHome = JSON.parse(fs.readFileSync(HOME_PATH, 'utf-8'));
		const newAway = JSON.parse(fs.readFileSync(AWAY_PATH, 'utf-8'));
		newHome.players = this.homeTeam.players;
		newAway.players = this.awayTeam.players;
		this.homeTeam = newHome;
		this.awayTeam = newAway;
	}

	getTeam(specifier) {
		return specifier === 'HOME' ? this.homeTeam : this.awayTeam;
	}

	handleEvent(event) {
		if (event.eventType === 'RESET_TIMER') {
			this.clearPeriodTransition();
		}
		if (this.matchTimer.handleTimerEvent(event)) {
			// true if event got picked up by timer
			for (const timer of this.redCardTimers) {
				timer.handleTimerEvent(event);
			}
			this.sendEvent({
				eventType: 'MATCH_TIMER_STATE',
				isRunning: this.matchTimer.isRunning(),
				section: this.matchTimer.getSection(),
				reset: event.eventType === 'RESET_TIMER',
			});
			return true;
		} else if (event.eventType === 'HALFTIME_TIMER') {
			this.halftimeTimer.startTimer();
			return true;
		}

		if (event.eventType === 'GOAL') {
			const points = this.getScorePoints(event);
			event.points = points;
			this.addScore(event.team === 'HOME', points);
			this.handleRedCardGoal(event);
			// this.pauseTimer();
		} else if (event.eventType === 'OWN_GOAL') {
			this.reduceScore(event.team === 'HOME');
		} else if (event.eventType.startsWith('POINT_')) {
			const points = this.getScorePoints(event);
			if (points) {
				event.points = points;
				this.addScore(event.team === 'HOME', points);
			}
			// this.pauseTimer();
		}

		if (event.eventType === 'FOUL') {
			this.addFoul(event.team === 'HOME');
		} else if (event.eventType === 'REMOVE_FOUL') {
			this.reduceFoul(event.team === 'HOME');
		} else if (event.eventType === 'CLEAR_FOULS') {
			this.foulsHome = this.foulsAway = 0;
		}

		if (event.eventType === 'RED_CARD') {
			this.addRedCardTimer(event);
		}

		if (event.eventType === 'SHOW_GOAL' || event.eventType === 'SHOW_OWN_GOAL') {
			this.addGoalScorerAction(event);
		}

		this.addEventData(event, this.getTeam(event.team));

		return false;
	}

	handlePeriodEnd(period) {
		if (period >= this.rules.periods) {
			this.sendEvent({ eventType: 'MATCH_END', period });
			return;
		}

		this.clearPeriodTransition();
		this.periodTransitionTimeout = setTimeout(() => {
			this.periodTransitionTimeout = null;
			this.matchTimer.updateTimeText(0);
			this.sendEvent({ eventType: 'NEXT_PERIOD', period: period + 1 });
			if (this.rules.resetFoulsEachPeriod) {
				this.sendEvent({ eventType: 'CLEAR_FOULS' });
			}
			if (this.rules.breakAfterPeriods?.includes(period)) {
				this.sendEvent({ eventType: 'HALFTIME_TIMER' });
			}
		}, 10_000);
	}

	clearPeriodTransition() {
		if (this.periodTransitionTimeout) {
			clearTimeout(this.periodTransitionTimeout);
			this.periodTransitionTimeout = null;
		}
	}

	getScorePoints(event) {
		return event.eventType === 'GOAL' ? 1 : 0;
	}

	pauseTimer() {
		if (this.matchTimer.isRunning()) {
			this.matchTimer.pauseTimer();
			for (const timer of this.redCardTimers) {
				timer.pauseTimer();
			}
		}
	}

	addGoalScorerAction(event) {
		const player = this.findPlayer(this.getTeam(event.team).players, event.number);
		let team = event.team;
		const ownGoal = event.eventType === 'SHOW_OWN_GOAL';
		if (ownGoal) {
			// Flip team to show it on the correct side in report
			team = team === 'HOME' ? 'AWAY' : 'HOME';
		}
		if (player) {
			const gameMinute = Math.floor(this.matchTimer.getElapsedTime() / 60_000) + 1;
			this.goalEvents.push({
				player,
				minute: gameMinute,
				team,
				scoreHome: this.scoreHome,
				scoreAway: this.scoreAway,
				ownGoal,
			});
		}
	}

	addEventData(event, team) {
		if (event.eventType === 'LINEUP') {
			event.players = team.players;
		} else if (event.eventType === 'SHOW_COACH') {
			event.coach = team.coach;
		} else if (event.eventType === 'SHOW_GOAL') {
			this.increasePlayerProperty(team, event, 'goals');
		} else if (event.eventType === 'SHOW_YELLOW_CARD') {
			this.increasePlayerProperty(team, event, 'yellowCards');
		} else if (event.eventType === 'SHOW_RED_CARD') {
			event.player = this.findPlayer(team.players, event.number);
		} else if (event.eventType === 'SHOW_BOTTOM_SCOREBOARD') {
			event.goalEvents = this.goalEvents;
		} else if (event.eventType === 'SHOW_OWN_GOAL') {
			event.player = this.findPlayer(team.players, event.number);
		} else if (event.eventType === 'SHOW_INTERVIEW') {
			event.player = this.findPlayer(team.players, event.number);
		}
	}

	increasePlayerProperty(team, event, property) {
		event.player = this.findPlayer(team.players, event.number);
		if (!event.player) {
			console.warn('Player not found:', event.number);
			return;
		}
		if (event.player[property]) {
			event.player[property]++;
		} else {
			event.player[property] = 1;
		}
	}

	findPlayer(players, number) {
		return players.find((player) => player.number == number);
	}

	handleRedCardGoal(event) {
		if (this.redCardTimers.length === 1) {
			// We do not support multiple red cards per team yet.
			// 1 timer means only one team with a red card -> goal could change that
			// 2 timers -> both teams with red card -> goal does not change anything
			const timer = this.redCardTimers[0];
			if (timer.getTeam() !== event.team) {
				this.sendEvent({
					eventType: 'CLEAR_RED_CARD',
					team: timer.getTeam(),
				});
				timer.resetTimer();
				this.redCardTimers = [];
			}
		}
	}

	addRedCardTimer(event) {
		const timer = new Timer(
			2 * 60 * 1000,
			(text) => {
				this.sendWS(`red${event.team.toLowerCase()}`, text);
			},
			() => {
				// remove timer from list on finish
				this.redCardTimers.splice(this.redCardTimers.indexOf(timer), 1);
			},
			event.team,
		);
		if (this.matchTimer.isRunning()) {
			timer.startTimer();
		}
		this.redCardTimers.push(timer);
	}

	addScore(homeTeam, points = 1) {
		if (homeTeam) {
			this.scoreHome += points;
		} else {
			this.scoreAway += points;
		}
	}

	reduceScore(homeTeam) {
		if (homeTeam) {
			this.scoreHome = Math.max(0, this.scoreHome - 1);
		} else {
			this.scoreAway = Math.max(0, this.scoreAway - 1);
		}
	}

	addFoul(homeTeam) {
		if (homeTeam) {
			this.foulsHome += 1;
		} else {
			this.foulsAway += 1;
		}
	}

	reduceFoul(homeTeam) {
		if (homeTeam) {
			this.foulsHome = Math.max(0, this.foulsHome - 1);
		} else {
			this.foulsAway = Math.max(0, this.foulsAway - 1);
		}
	}
}
