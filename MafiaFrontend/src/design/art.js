import mafia from '../assets/art/mafia.jpg';
import doctor from '../assets/art/doctor.jpg';
import detective from '../assets/art/detective.jpg';
import lady from '../assets/art/lady.jpg';
import citizen from '../assets/art/citizen.jpg';
import moon from '../assets/art/moon.jpg';
import dossier from '../assets/art/dossier.jpg';
import gate from '../assets/art/gate.jpg';
import smoke from '../assets/art/smoke.png';
import cardUnknown from '../assets/art/card_unknown.jpg';
import cardMafia from '../assets/art/card_mafia.jpg';
import cardDoctor from '../assets/art/card_doctor.jpg';
import cardDetective from '../assets/art/card_detective.jpg';
import cardLady from '../assets/art/card_lady.jpg';
import cardCitizen from '../assets/art/card_citizen.jpg';
import fog from '../assets/art/fog.png';
import nightVideo from '../assets/art/night.mp4';
import introVideo from '../assets/art/intro.mp4';
import introPoster from '../assets/art/intro.jpg';
import flightVideo from '../assets/art/flight.mp4';
import flightPoster from '../assets/art/flight.jpg';
import morningVideo from '../assets/art/sunrise.mp4';
import morningPoster from '../assets/art/sunrise.jpg';
import mafiaWinVideo from '../assets/art/mafiawin.mp4';
import mafiaWinPoster from '../assets/art/mafiawin.jpg';
import townWinVideo from '../assets/art/townwin.mp4';
import townWinPoster from '../assets/art/townwin.jpg';

export const roleArt = { mafia, doctor, detective, lady, citizen };
export const cards = { unknown: cardUnknown, mafia: cardMafia, doctor: cardDoctor, detective: cardDetective, lady: cardLady, citizen: cardCitizen };
export { moon, fog, dossier, gate, smoke, nightVideo, introVideo, introPoster, flightVideo, flightPoster, morningVideo, morningPoster, mafiaWinVideo, mafiaWinPoster, townWinVideo, townWinPoster };

// Serverrollen -> Bild-Schluessel
export const roleKey = (role) => ({
  mafia: 'mafia', arzt: 'doctor', doctor: 'doctor', detektiv: 'detective', detective: 'detective', lady: 'lady'
}[role?.toLowerCase()] || 'citizen');
