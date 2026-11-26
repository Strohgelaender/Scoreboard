import { BasketballGameService } from './games/basketballGameService.js';
import { BeachSoccerGameService } from './games/beachSoccerGameService.js';
import { FutsalGameService } from './games/futsalGameService.js';
import { SoccerGameService } from './games/soccerGameService.js';

const GAME_SERVICES = {
	BASKETBALL: BasketballGameService,
	BEACHSOCCER: BeachSoccerGameService,
	FUTSAL: FutsalGameService,
	FUSSBALL: SoccerGameService,
	SOCCER: SoccerGameService,
};

export function createGameService(sendEvent, sendWS, sport = process.env.SPORT || 'basketball') {
	const sportName = sport.trim().toUpperCase().replace(/[-_ ]/g, '');
	const service = GAME_SERVICES[sportName];
	if (!service) {
		throw new Error(`Unsupported SPORT "${sport}". Choose one of: ${Object.keys(GAME_SERVICES).join(', ')}`);
	}
	return new service(sendEvent, sendWS);
}
