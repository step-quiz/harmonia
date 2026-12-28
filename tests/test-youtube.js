// Títol i artista a partir del títol del vídeo i del nom del canal
global.window = {}; require('../js/youtube.js'); const Y = window.HARMONIA.youtube; let mal = 0;
for (const [t, c, titol, artista] of [
  ['Bruno Mars - The Lazy Song (Official Music Video)', 'Bruno Mars', 'The Lazy Song', 'Bruno Mars'],
  ['Adele - Hello (Official Music Video)', 'AdeleVEVO', 'Hello', 'Adele'],
  ['Rocket Man (I Think It\'s Going To Be A Long, Long Time)', 'Elton John - Topic', 'Rocket Man (I Think It\'s Going To Be A Long, Long Time)', 'Elton John'],
  ['Hey Jude - Remastered 2015', 'The Beatles - Topic', 'Hey Jude', 'The Beatles'],
  ['The Beatles - Hey Jude - Remastered 2015', 'x', 'Hey Jude', 'The Beatles'],
  ['Elefants - Els Amics', 'Els Amics', 'Elefants', 'Els Amics'],
  ['The Lazy Song [Lyrics]', 'BrunoMarsVEVO', 'The Lazy Song', 'Bruno Mars'],
  ['Jay-Z – 99 Problems | HD', 'JAY-Z', '99 Problems', 'Jay-Z'],
  ['Video Killed The Radio Star', 'The Buggles', 'Video Killed The Radio Star', 'The Buggles']
]) { const r = Y.separa(t, c); if (r.titol !== titol || r.artista !== artista) { mal++; console.log('MAL', t, r); } }
console.log(mal ? mal + ' errors' : 'Títols de YouTube: bé'); process.exit(mal ? 1 : 0);
