import {config} from './config.js'

export const words = {
  title: document.title, play:'Play', help:'How to Play', back:'Back',
  pause:'Pause', paused:'Paused', resume:'Resume', restart:'Restart',
  menu:'Main Menu', again:'Rematch', select:'Character Select', sound:'Sound', on:'On', off:'Off',
  empty:'No active characters available.', invalid:'Unable to load the character roster. Check the catalog and reload.',
  player:'Player 1', random:'Random', roster:'Characters', matchup:'Match Up',
  choose:['Select Player 1','Select CPU'], confirm:['Confirm Player 1','Confirm CPU','Start Match'],
  stats:{speed:'Speed',kick:'Kick',jump:'Jump'},
  victory:'Victory', defeat:'Defeat', draw:'Draw', goal:'GOAL!', start:'GO!',
  left:'Left', right:'Right', jump:'Jump', kick:'Kick', move:'Move',
  pad:'Touch controls', blue:'You', red:'CPU', rotate:'Turn sideways for a larger pitch',
  guide:`You start on the left. Score in the right goal. Most goals in ${config.match.duration} seconds wins.`,
  tip:'Jump into high balls to head them. Kick in midair for a volley!',
  touch:'Hold a direction and tap jump or kick. Use the pause button to take a break.',
  keys:[['move','A D  /  ← →'],['jump','W  /  ↑'],['kick','Space  /  X'],['pause','Esc']]
}
