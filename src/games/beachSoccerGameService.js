import { GameService } from '../gameService.js';

export class BeachSoccerGameService extends GameService {
	constructor(sendEvent, sendWS) {
		super(sendEvent, sendWS, {
			game: 'beachsoccer',
			periodDuration: 12 * 60 * 1000,
			defaultTime: '12:00',
			periods: 3,
			countUp: false,
			halfTimeAfterPeriods: [2],
			resetFoulsEachPeriod: true,
			leagueName: 'Deutsche Beachsoccer-Liga',
			tableDifferenceLabel: 'Tordiff.',
			leagueLogo: null,
			tableRelegationPositions: [9],
			tableLastPositions: [10],
			tablePromotionPositions: [],
		});
	}
}
