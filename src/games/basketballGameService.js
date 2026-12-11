import { GameService } from '../gameService.js';

const POINT_VALUES = {
	POINT_1: 1,
	POINT_2: 2,
	POINT_3: 3,
};

export class BasketballGameService extends GameService {
	constructor(sendEvent, sendWS) {
		super(sendEvent, sendWS, {
			game: 'basketball',
			periodDuration: 10 * 60 * 1000,
			periods: 4,
			defaultTime: '10:00',
			countUp: false,
			lineupCourtMarking: 'basketball-three-point',
			resetFoulsEachPeriod: true,
			breakAfterPeriods: [2],
			leagueName: 'Bayernliga Herren Mitte',
			tableDifferenceLabel: 'Korbdiff.',
			leagueLogo: null,
			tableRelegationPositions: [],
			tableLastPositions: [11, 12],
			tablePromotionPositions: [1],
		});
	}

	getScorePoints(event) {
		return POINT_VALUES[event.eventType] ?? (event.eventType === 'GOAL' ? 2 : 0);
	}
}
