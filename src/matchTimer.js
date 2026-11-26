export class MatchTimer {
	constructor(periodDuration, periods, stepFunction, onPeriodEnd, countUp = false) {
		this.periodDuration = periodDuration;
		this.periods = periods;
		this.stepFunction = stepFunction;
		this.onPeriodEnd = onPeriodEnd;
		this.countUp = countUp;
		this.section = 1;
		this.periodElapsed = 0;
		this.periodDurationAdjustment = 0;
		this.completedDuration = 0;
		this.startedAt = null;
		this.stepper = null;
		this.timeText = null;
		this.onPause = null;
		this.finished = false;
		this.updateTimeText(0);
	}

	handleTimerEvent(event) {
		switch (event.eventType) {
			case 'START_TIMER':
				this.toggleTimer();
				return true;
			case 'RESET_TIMER':
				this.resetTimer();
				return true;
			case 'ADD_TIME':
				this.addTime(event.time);
				return true;
			default:
				return false;
		}
	}

	toggleTimer() {
		if (this.isRunning()) {
			this.pauseTimer();
		} else {
			this.startTimer();
		}
	}

	startTimer() {
		if (this.isRunning() || this.finished || this.section > this.periods) {
			return;
		}
		this.startedAt = Date.now();
		this.stepper = setInterval(() => this.update(), 100);
		this.onPause?.(true);
		this.update();
	}

	pauseTimer() {
		if (!this.isRunning()) {
			return;
		}
		this.periodElapsed = this.getCurrentPeriodElapsed();
		this.startedAt = null;
		clearInterval(this.stepper);
		this.stepper = null;
		this.onPause?.(false);
		this.updateTimeText();
	}

	addTime(seconds) {
		if (this.finished) {
			return;
		}
		this.periodDurationAdjustment += seconds * 1000;
		this.update();
	}

	update() {
		const elapsed = this.getCurrentPeriodElapsed();
		if (elapsed >= this.getCurrentPeriodDuration()) {
			this.finishPeriod();
			return;
		}
		this.updateTimeText(elapsed);
	}

	finishPeriod() {
		if (this.finished) {
			return;
		}
		const finishedPeriod = this.section;
		this.periodElapsed = this.getCurrentPeriodDuration();
		this.startedAt = null;
		clearInterval(this.stepper);
		this.stepper = null;
		this.updateTimeText();
		if (finishedPeriod < this.periods) {
			this.completedDuration += this.periodElapsed;
			this.section++;
			this.periodElapsed = 0;
			this.periodDurationAdjustment = 0;
		} else {
			this.finished = true;
		}
		this.onPause?.(false);
		this.onPeriodEnd(finishedPeriod);
	}

	updateTimeText(periodElapsed = this.periodElapsed) {
		const totalElapsed = this.completedDuration + periodElapsed;
		const displayTime = this.countUp ? totalElapsed : this.getCurrentPeriodDuration() - periodElapsed;
		const totalSeconds = Math.floor(Math.max(0, displayTime) / 1000);
		const minutes = Math.floor(totalSeconds / 60);
		const seconds = totalSeconds % 60;
		const text = `${minutes < 10 ? '0' : ''}${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
		if (this.timeText !== text) {
			this.timeText = text;
			this.stepFunction?.(text);
		}
	}

	getCurrentPeriodElapsed() {
		return this.periodElapsed + (this.isRunning() ? Date.now() - this.startedAt : 0);
	}

	getElapsedTime() {
		return this.completedDuration + this.getCurrentPeriodElapsed();
	}

	getCurrentPeriodDuration() {
		return Math.max(0, this.periodDuration + this.periodDurationAdjustment);
	}

	getTimeText() {
		return this.timeText;
	}

	getSection() {
		return this.section;
	}

	isRunning() {
		return this.stepper !== null;
	}

	resetTimer() {
		clearInterval(this.stepper);
		this.stepper = null;
		this.section = 1;
		this.periodElapsed = 0;
		this.periodDurationAdjustment = 0;
		this.completedDuration = 0;
		this.startedAt = null;
		this.finished = false;
		this.updateTimeText(0);
		this.onPause?.(false);
	}
}
