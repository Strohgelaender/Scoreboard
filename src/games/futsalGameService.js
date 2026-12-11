import { GameService } from '../gameService.js';

export class FutsalGameService extends GameService {
	constructor(sendEvent, sendWS) {
		super(sendEvent, sendWS, {
			game: 'futsal',
			periodDuration: 20 * 60 * 1000,
			defaultTime: '20:00',
			periods: 2,
			countUp: false,
			halftimeDuration: (14 * 60 + 30) * 1000,
			resetFoulsEachPeriod: true,
			breakAfterPeriods: [1],
			leagueName: 'Futsal Bundesliga',
			tableDifferenceLabel: 'Tordiff.',
			leagueLogo: '/images/Futsal-BL_Logo_rechts_RGB_neg.png',
			tableRelegationPositions: [9],
			tableLastPositions: [10],
			tablePromotionPositions: [],
		});
	}
}
