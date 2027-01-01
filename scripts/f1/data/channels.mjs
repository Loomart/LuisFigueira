/**
 * Canales de YouTube de los que se leen los últimos vídeos (su RSS público, sin clave). Los de los equipos son los
 * que enlaza el canal oficial de la F1 (youtube.com/@Formula1/channels); el id de cada equipo es el de F1DB.
 */
const channel = (id, name, lang, yt, handle) => ({ id, name, lang, url: `https://www.youtube.com/feeds/videos.xml?channel_id=${yt}`, page: `https://www.youtube.com/${handle}` });

export const CHANNELS = [
  channel('f1', 'FORMULA 1', 'en', 'UCB_qr75-ydFVKSF9Dmo6izg', '@Formula1'),
  channel('mercedes', 'Mercedes-AMG F1', 'en', 'UC7_VGkwCoKfqh1eZEkzey3A', '@MercedesAMGF1'),
  channel('red-bull', 'Oracle Red Bull Racing', 'en', 'UCQIyqMWCdx1GBvbw_Yi6lEA', '@redbullracing'),
  channel('racing-bulls', 'Visa Cash App Racing Bulls', 'en', 'UCU56G7ZKkB7xkua6EhMz5dg', '@visacashapprb'),
  channel('mclaren', 'McLaren Racing', 'en', 'UC8dxVgZl9u5HeCOXnosCtuQ', '@McLarenRacing'),
  channel('ferrari', 'Ferrari', 'en', 'UCd8iY-kEHtaB8qt8MH--zGw', '@Ferrari'),
  channel('alpine', 'Alpine', 'en', 'UCzH4Iwlm8kI09wXbgHvFfIg', '@AlpineCars'),
  channel('audi', 'Audi Revolut F1 Team', 'en', 'UCcicfsG1VMbBqV0jlM7caZw', '@AudiF1TV'),
  channel('cadillac', 'Cadillac Formula 1 Team', 'en', 'UCARJ7OAocZ3D9k1F3DHGftQ', '@CadillacF1TeamOfficial'),
  channel('williams', 'Atlassian Williams F1 Team', 'en', 'UC4AnEj7Pj9ODVhwojHPqAMA', '@williamsf1tv'),
  channel('aston-martin', 'Aston Martin Aramco F1', 'en', 'UC8pLH6_Dz4QwKYE-dtcaxeg', '@AstonMartinF1Team'),
  channel('haas', 'TGR Haas F1 Team', 'en', 'UCaGImPpcZdJ_8Iu20lCbHHw', '@HaasF1Team'),
  channel('sky', 'Sky Sports F1', 'en', 'UC3kxJQ9RfaS5CKeYbbFMi4Q', '@skysportsf1'),
  channel('the-race', 'THE RACE', 'en', 'UCaTxfj0BzL-MaCy-YUqPRoQ', '@WeAreTheRace'),
  channel('soymotor', 'SoyMotor', 'es', 'UCriizUOvtsM4mhLw1KGVzvQ', '@soymotor'),
  channel('f1academy', 'F1 Academy', 'en', 'UCNtiHO5dvgowvZScesaKUqA', '@F1Academy'),
];
