import { GameService } from '../gameService.js';

export class SoccerGameService extends GameService {
	constructor(sendEvent, sendWS) {
		super(sendEvent, sendWS, {
			game: 'soccer',
			periodDuration: 45 * 60 * 1000,
			defaultTime: '00:00',
			periods: 2,
			countUp: true,
			breakAfterPeriods: [1],
			preGameText: '2. Spieltag | Kreisklasse A Heidelberg',
			leagueName: 'Kreisklasse A Heidelberg',
			tableDifferenceLabel: 'Tordiff.',
			leagueLogo: null,
			tableRelegationPositions: [9],
			tableLastPositions: [10],
			tablePromotionPositions: [],
		});
	}
}
