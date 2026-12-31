// What the player learns about each city. Every fact was read in the source it links to, docs/cities.md says how.
//   on     street names where it comes up
//   near   a place on the map, 'start' or 'goal', with `within` metres
//   treat  comes with the day's pastry
// Facts without any of these fit anywhere.
// Cards come after a challenge, three at a time (src/cards.ts): bike activism and infrastructure, for any ride in the city.
// `services` are the ways to get a bike there, all in the same tone, in the order of the alphabet.
// Hints are for the day before and must not give the city away by name.
                                         
                                      
                                        

const WIKI = 'https://en.wikipedia.org/wiki/';

export const FACTS = {
  hamburg: {
    hello: 'Moin, Hamburg!',
    hints: [
      'It has more bridges than Amsterdam, London and Venice together.',
      'Since 1911 you can take a bike under its river, in a tunnel with lifts.',
      'Its lake is really a river, first dammed in 1190 for a mill.',
      'About 20 people founded a cycling club here in April 1869.',
    ],
    facts: [
      { id: 'bunker', title: 'The green bunker', near: 'start', within: 350, on: ['Feldstraße'], text: 'The grey giant on Feldstraße was built as an air-raid shelter. Now a garden grows on its roof, and a path of 560 m winds up to it.', source: 'Hamburg Tourismus', url: 'https://www.hamburg-tourism.de/shoppen-geniessen/szene-nachtleben/bunker-feldstrasse/' },
      { id: 'karo', title: 'Karolinenviertel', on: ['Marktstraße', 'Karolinenstraße'], text: 'No chain stores here. Many designers on Marktstraße make their things in the district and sell them in their own shops.', source: 'Hamburg Tourismus', url: 'https://www.hamburg-tourism.de/das-ist-hamburg/stadtteile/hamburger-ecken-entdecken/szene-route-das-kreative-karoviertel/' },
      { id: 'tower', title: 'The TV tower', near: 'Fernsehturm', within: 500, on: ['Rentzelstraße', 'Messeplatz', 'Lagerstraße'], text: 'The tower above you is the Heinrich-Hertz-Turm. It was built from 1965 to 1968 and is 279 m high.', source: 'Wikipedia', url: `${WIKI}Heinrich-Hertz-Turm` },
      { id: 'haller', title: 'Hallerstraße', on: ['Hallerstraße', 'Hallerplatz'], text: 'Named after Nicolaus Ferdinand Haller, a mayor from a Jewish family. The Nazis took his name off the street in 1938. In June 1945 it came back.', source: 'Key Documents of German-Jewish History', url: 'https://keydocuments.net/article/grolle-renaming-streets' },
      { id: 'harvestehude', title: 'Harvestehuder Weg', on: ['Harvestehuder Weg'], text: 'The street along the lake, from Alte Rabenstraße to the Krugkoppel bridge, was turned into a bicycle street in 2014.', source: 'Wikipedia', url: `${WIKI}Harvestehuder_Weg` },
      { id: 'lake', title: 'The Alster', near: 'Außenalster', within: 700, on: ['Krugkoppel', 'Fernsicht', 'Bellevue', 'Schöne Aussicht', 'Alsterufer', 'Kennedybrücke'], text: 'This lake is really a river. It was dammed in 1190 to drive a mill, and a second dam in 1235 made it look like a lake.', source: 'Wikipedia', url: `${WIKI}Alster` },
      { id: 'towpath', title: 'Leinpfad', on: ['Leinpfad'], text: 'Leinpfad means towpath. In the 19th century, people pulled barges up the Alster from its bank.', source: 'Hamburg Tourismus', url: 'https://www.hamburg-tourism.de/das-ist-hamburg/stadtteile/hamburger-ecken-entdecken/alster-route-von-der-binnenalster-bis-ins-alstertal/' },
      { id: 'market', title: 'Isemarkt', on: ['Isestraße', 'Eppendorfer Baum', 'Hochallee'], text: 'Every Tuesday and Friday, about 200 stalls fill almost a kilometre of Isestraße.', source: 'Hamburg Travel', url: 'https://www.hamburg-travel.com/see-explore/events/events-calendar/isemarkt/' },
      { id: 'michel', title: 'The Michel', near: 'Michel', within: 700, text: 'The clock faces on this church tower are 8 m wide. Each minute hand is almost 5 m long.', source: 'Wikipedia', url: `${WIKI}St._Michael%27s_Church,_Hamburg` },
      { id: 'bun', title: 'Franzbrötchen', treat: true, text: 'Nobody knows who invented it. One story: under French rule, a baker fried French-style bread in butter, with cinnamon and sugar.', source: 'Hamburg Tourismus', url: 'https://www.hamburg-tourism.de/magazin/das-geheimnis-der-franzbroetchen/' },
      { id: 'side', title: 'Bicycle streets', lane: true, text: 'On a German bicycle street, bikes may ride side by side, and nobody may go faster than 30 km/h.', source: 'ADFC Hamburg', url: 'https://hamburg.adfc.de/fileadmin/Gliederungen/Pedale/hamburg/user_upload/Verkehr/Fahrradstrassen/20141210-flyer-fahrradstrassen.pdf' },
      { id: 'tunnel', title: 'Under the Elbe', text: 'Since 1911 you can take your bike under the river. Lifts bring it down to the old Elbe tunnel, 24 m below.', source: 'Wikipedia', url: `${WIKI}Old_Elbe_tunnel` },
      { id: 'share', title: 'One trip in five', text: 'In 2022, 22% of all trips in Hamburg were made by bike. Five years earlier it was 15%.', source: 'City of Hamburg, report for 2023', url: 'https://epub.sub.uni-hamburg.de/epub/volltexte/2025/189021/pdf/kurzbericht_rad_und_fussverkehr_2023_data_1.pdf' },
      { id: 'hire', title: 'StadtRAD', text: 'Hamburg’s hire bikes made over two million trips in 2026. There are about 4,550 of them, at almost 370 stations.', source: 'Deutsche Bahn', url: 'https://www.deutschebahn.com/de/presse/presse-regional/pr-hamburg-de/aktuell/presseinformationen-regional/StadtRAD-Hamburg-knackt-wieder-Marke-von-zwei-Millionen-Fahrten--14119802' },
      { id: 'club', title: 'An early club', text: 'In April 1869, about 20 people in Eimsbüttel founded a club for riding velocipedes. It later became the Altonaer Bicycle-Club.', source: 'Altonaer Bicycle-Club, statutes', url: 'https://epub.sub.uni-hamburg.de/epub/volltexte/2020/99323/pdf/Statuten_RePrint.pdf' },
      { id: 'bridges', title: 'City of bridges', text: 'Hamburg has about 2,300 to 2,500 bridges. That is more than Amsterdam, London and Venice together.', source: 'Guinness World Records', url: 'https://www.guinnessworldrecords.com/world-records/101141-city-with-most-bridges' },
      { id: 'race', title: 'Cyclassics', text: 'Professionals have raced through Hamburg since 1996. Jan Ullrich won in 1997, two weeks after his Tour de France.', source: 'Cyclassics Hamburg', url: 'https://www.cyclassics-hamburg.de/en/info/historie' },
    ],
    cards: [
      { id: 'mass', big: '6,039', title: 'One very long ride', text: 'That many cyclists rode at Hamburg’s Critical Mass on 26 June 2015. It still rolls on the last Friday of every month, and everyone can join.', source: 'criticalmass.in', url: 'https://www.criticalmass.in/statistic/top' },
      { id: 'bus', big: '7:30', title: 'A school bus made of bikes', text: 'On Fridays, children in Altona cycle to school together, with two police officers on bikes. From 16 riders on, the group counts as one vehicle.', source: 'Nahverkehr Hamburg, October 2026', url: 'https://www.nahverkehrhamburg.de/eltern-gegen-elterntaxis-warum-kinder-in-altona-ueber-rot-fahren-duerfen-217631/' },
      { id: 'growth', big: '+118%', title: 'More than twice the bikes', text: 'From 2000 to 2025, bike traffic in Hamburg more than doubled. Car traffic fell by 19% in the same time.', source: 'ADFC', url: 'https://www.adfc.de/neuigkeit/hamburg-radverkehr-waechst-weiter' },
      { id: 'highway', big: '3.60 m', title: 'A highway for bikes', text: 'A bike highway to Geesthacht is being built piece by piece. On Halskestraße, ready since 2022, both directions share a path at least 3.60 m wide.', source: 'veloroute.hamburg', url: 'https://veloroute.hamburg/rsw-geesthacht' },
      { id: 'star', big: '80 starts', title: 'Over the big bridge', text: 'In June 2026, thousands cycled from more than 80 places to Jungfernstieg, over the Köhlbrand bridge. Police counted 6,500, the organisers 13,500.', source: 'Volksstimme', url: 'https://www.volksstimme.de/panorama/tausende-radler-bei-fahrradsternfahrt-in-hamburg-4271280' },
      { id: 'tunnel', big: '300,000', title: 'Under the river by bike', text: 'That many cyclists take the old Elbe tunnel every year, 24 m below the river. It opened in 1911, and cars have been banned since 2019.', source: 'Radio Reeperbahn', url: 'https://radioreeperbahn.de/2026/09/07/alter-elbtunnel-feiert-jubilaeum-und-ist-wieder-voll-nutzbar/', also: { source: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Old_Elbe_tunnel' } },
      { id: 'garage', big: '600', title: 'A garage just for bikes', text: 'Hamburg’s first bike garage opened at Kellinghusenstraße in 2021. It has 600 spaces on two floors, and most of them are free to use.', source: 'Hamburg Travel', url: 'https://www.hamburg-travel.com/see-explore/routes-tours/bicycle-tours-1/hamburgs-first-bicycle-parking-garage' },
      { id: 'club', big: '1869', title: 'An early club', text: 'In April 1869, about 20 people in Eimsbüttel founded a club for riding velocipedes. It later became the Altonaer Bicycle-Club.', source: 'Altonaer Bicycle-Club, statutes', url: 'https://epub.sub.uni-hamburg.de/epub/volltexte/2020/99323/pdf/Statuten_RePrint.pdf' },
    ],
    services: {
      checked: '2026-12-28',
      list: [
        { name: 'Bolt', what: 'Shared e-bikes, by the minute', url: 'https://bolt.eu/en/cities/hamburg/' },
        { name: 'Dance', what: 'E-bike subscription', url: 'https://dance.co/' },
        { name: 'StadtRAD', what: 'The city’s hire bikes, at stations', url: 'https://www.stadtrad.hamburg.de' },
        { name: 'Swapfiets', what: 'Bike and e-bike subscription', url: 'https://swapfiets.de/en-DE/stores/hamburg' },
      ],
    },
  },
  berlin: {
    hello: 'Tach, Berlin!',
    hints: [
      'The Tour de France started here in 1987, for the city’s 750th birthday.',
      'A bike route of about 160 km follows a border that is gone.',
      'The jam doughnut named after this city is called a pancake here.',
      'In 1898, a map for cyclists showed in red where they could not ride.',
    ],
    facts: [
      { id: 'boom', title: 'Oberbaumbrücke', near: 'start', within: 250, on: ['Oberbaumbrücke', 'Oberbaumstraße'], text: 'The name comes from a tree trunk with metal spikes. At night it blocked the river here, to stop smugglers.', source: 'Wikipedia', url: `${WIKI}Oberbaum_Bridge` },
      { id: 'border', title: 'A bridge for walkers', on: ['Schlesische Straße', 'Skalitzer Straße', 'Köpenicker Straße', 'Falckensteinstraße'], text: 'From 1961 to 1989 the Oberbaumbrücke was a border crossing, open only to people on foot. Cars came back in 1994.', source: 'Stiftung Berliner Mauer', url: 'https://www.stiftung-berliner-mauer.de/en/node/1863' },
      { id: 'gallery', title: 'East Side Gallery', on: ['Mühlenstraße', 'Stralauer Platz'], text: 'The longest piece of the Berlin Wall still standing is 1,316 m long.', source: 'visitBerlin', url: 'https://www.visitberlin.de/en/berlin-wall-bike-tour' },
      { id: 'stones', title: 'The line in the street', on: ['Bethaniendamm', 'Engeldamm', 'Sebastianstraße', 'Zimmerstraße', 'Stresemannstraße', 'Ebertstraße', 'Bernauer Straße'], text: 'Look down in the city centre: for 5.7 km, a double row of cobblestones shows where the Wall stood.', source: 'visitBerlin', url: 'https://www.visitberlin.de/en/berlin-wall-bike-tour' },
      { id: 'heine', title: 'Heinrich-Heine-Straße', on: ['Heinrich-Heine-Straße', 'Prinzenstraße'], text: 'This street was cut in two by the Wall, with a border crossing in the middle.', source: 'visitBerlin', url: 'https://www.visitberlin.de/en/berlin-wall-bike-tour' },
      { id: 'charlie', title: 'Checkpoint Charlie', near: 'Checkpoint Charlie', within: 350, text: 'Charlie only stands for C, after the checkpoints Alpha and Bravo. In October 1961, ten American and ten Soviet tanks faced each other here.', source: 'Wikipedia', url: `${WIKI}Checkpoint_Charlie` },
      { id: 'linden', title: 'Unter den Linden', on: ['Unter den Linden', 'Schloßplatz'], text: 'Berlin’s grand avenue began in the 16th century as a riding path to the prince’s hunting grounds. It is 1,480 m long.', source: 'Wikipedia', url: `${WIKI}Unter_den_Linden` },
      { id: 'ban', title: 'No bikes, please', on: ['Friedrichstraße', 'Leipziger Straße', 'Behrenstraße', 'Französische Straße'], text: 'Cyclists were once banned from Unter den Linden, Friedrichstraße and Leipziger Straße. An 1898 map marked such streets in red.', source: 'Berliner Zeitung', url: 'https://www.berliner-zeitung.de/article/geschichte-der-radfahrbewegung-berlins-erste-radfahrplaene-gab-es-bereits-1888-71952' },
      { id: 'gate', title: 'Brandenburg Gate', near: 'goal', within: 500, text: 'Napoleon took the four horses on top to Paris after 1806. Eight years later they were back.', source: 'Berlin.de', url: 'https://www.berlin.de/en/attractions-and-sights/3560266-3109842-brandenburg-gate.en.html' },
      { id: 'canal', title: 'Landwehrkanal', on: ['Paul-Lincke-Ufer', 'Fraenkelufer', 'Hallesches Ufer', 'Tempelhofer Ufer', 'Maybachufer', 'Planufer', 'Reichpietschufer'], text: 'This canal is about 10 km long and was dug from 1845 to 1850. Boats brought building materials along it as the city grew.', source: 'Berlin.de', url: 'https://www.berlin.de/en/attractions-and-sights/5321177-3104052-landwehr-canal.en.html' },
      { id: 'demos', title: 'Demos', text: 'More than 6,000 demos and rallies were counted in Berlin in 2023. That is about 16 every day.', source: 'Berliner Kurier', url: 'https://www.berliner-kurier.de/article/mehr-als-6000-demos-und-versammlungen-2023-in-berlin-2171769' },
      { id: 'field', title: 'Tempelhofer Feld', near: 'Tempelhofer Feld', within: 1100, text: 'An airport until October 2008, a public park since May 2010. The runways are still there, and you can cycle on them.', source: 'Wikipedia', url: `${WIKI}Berlin_Tempelhof_Airport` },
      { id: 'star', title: 'Sternfahrt', near: 'Siegessäule', within: 700, on: ['Straße des 17. Juni'], text: 'Once a year, tens of thousands of cyclists ride to the Großer Stern from 20 starting points, partly on closed motorways. The first ride was in 1977.', source: 'ADFC Berlin', url: 'https://berlin.adfc.de/artikel/adfc-sternfahrt-en' },
      { id: 'bun', title: 'Pfannkuchen', treat: true, text: 'Much of the world calls this doughnut a Berliner. In Berlin it is a Pfannkuchen, which means pancake.', source: 'Wikipedia', url: `${WIKI}Berliner_(doughnut)` },
      { id: 'trail', title: 'The Wall trail', text: 'You can cycle around the whole former West Berlin. The Wall trail follows the old border for about 160 km.', source: 'visitBerlin', url: 'https://www.visitberlin.de/en/berlin-wall-bike-tour' },
      { id: 'tour', title: 'Le Tour in Berlin', text: 'On 1 July 1987 the Tour de France started in West Berlin, for the city’s 750th birthday.', source: 'Wikipedia', url: `${WIKI}1987_Tour_de_France` },
      { id: 'six', title: 'Six days in circles', text: 'Berlin’s six-day race was first held in 1909, in a hall at the zoo. 15 teams of two riders took part.', source: 'Wikipedia', url: `${WIKI}Six_Days_of_Berlin` },
      { id: 'path', title: 'The oldest cycle path', text: 'Berlin’s oldest surviving cycle path is in Zehlendorf. It was built around 1898, and about 500 m of its cobbles are left.', source: 'Der Tagesspiegel', url: 'https://www.tagesspiegel.de/berlin/heute-nur-noch-rinnstein-so-sieht-berlins-altester-radweg-aus--aus-dem-19-jahrhundert-126659.html' },
      { id: 'count', title: 'The quiet years', text: 'From 1951 to 1979, cycling in West Berlin fell by 90%, by the Senate’s own count.', source: 'Berliner Zeitung', url: 'https://www.berliner-zeitung.de/article/geschichte-der-radfahrbewegung-berlins-erste-radfahrplaene-gab-es-bereits-1888-71952' },
    ],
    cards: [
      { id: 'motorway', big: '30,000', title: 'Bikes on the motorway', text: 'More than 30,000 people joined the Sternfahrt on 7 June 2026, partly on closed motorways. The first one, in 1977, was a protest against a new motorway.', source: 'ADFC Berlin', url: 'https://berlin.adfc.de/artikel/adfc-sternfahrt-2026' },
      { id: 'law', big: '105,425', title: 'Signed for better cycling', text: 'That many signatures came together in three and a half weeks. In June 2018 the campaign led to Germany’s first cycling law.', source: 'ADFC symposium 2017', url: 'https://www.adfc.de/fileadmin/user_upload/Expertenbereich/Politik_und_Verwaltung/Fachtagungen/Download/ADFC_Symposium_2017_Stark_Volksentscheid_Fahrrad_Berlin.pdf', also: { source: 'taz', url: 'https://taz.de/Berliner-Radgesetz-wird-verabschiedet/!5512281/' } },
      { id: 'popup', big: '10 weeks', title: 'Lanes that popped up', text: 'In 2020, Friedrichshain-Kreuzberg built Europe’s first pop-up bike lanes. They took about 10 weeks. A normal bike lane in Berlin can take 10 years.', source: 'Deutsche Umwelthilfe', url: 'https://www.duh.de/fileadmin/user_upload/download/Projektinformation/Verkehr/Pop-up-Radwege/Infografik_Pop-up-Radwege.pdf' },
      { id: 'bridge', big: '4 million', title: 'The busiest crossing', text: 'Oberbaumbrücke has Berlin’s busiest bike counter. In 2025 it counted just over 4 million bikes, 2.5% more than the year before.', source: 'Tagesspiegel Checkpoint', url: 'https://checkpoint.tagesspiegel.de/langmeldung/77KYKJMVChyPql8CwS77Bp' },
      { id: 'cargo', big: '300', title: 'Cargo bikes for free', text: 'More than 300 cargo bikes and rickshaws can be borrowed for free in and around Berlin. The project is called fLotte.', source: 'fLotte Berlin, 2026', url: 'https://flotte-berlin.de/300-raeder-stark/' },
      { id: 'bus', big: '3.3 km', title: 'A school bus made of bikes', text: 'Since May 2023, children in Bohnsdorf have cycled to school together on Fridays, with adults around them. 3.3 km take them about 25 minutes.', source: 'taz', url: 'https://taz.de/Rad-als-nachhaltige-Verkehrsmobilitaet/!6021347' },
      { id: 'quiet', big: '−90%', title: 'The quiet years', text: 'From 1951 to 1979, cycling in West Berlin fell by 90%, by the Senate’s own count.', source: 'Berliner Zeitung', url: 'https://www.berliner-zeitung.de/article/geschichte-der-radfahrbewegung-berlins-erste-radfahrplaene-gab-es-bereits-1888-71952' },
      { id: 'path', big: '1898', title: 'The oldest cycle path', text: 'Berlin’s oldest surviving cycle path is in Zehlendorf. It was built around 1898, and about 500 m of its cobbles are left.', source: 'Der Tagesspiegel', url: 'https://www.tagesspiegel.de/berlin/heute-nur-noch-rinnstein-so-sieht-berlins-altester-radweg-aus--aus-dem-19-jahrhundert-126659.html' },
    ],
    services: {
      checked: '2026-12-28',
      list: [
        { name: 'Bolt, Dott, Lime and Voi', what: 'Shared e-bikes, by the minute', url: 'https://www.berlin.de/en/getting-around/bikesharing/' },
        { name: 'Dance', what: 'E-bike subscription', url: 'https://dance.co/' },
        { name: 'nextbike', what: 'Hire bikes and e-bikes, by the minute', url: 'https://www.nextbike.de/berlin/en' },
        { name: 'Swapfiets', what: 'Bike and e-bike subscription', url: 'https://swapfiets.de/en-DE/stores' },
      ],
    },
  },
  paris: {
    hello: 'Bonjour, Paris !',
    hints: [
      'Cars here drive 9.6 km/h on average.',
      'On one of its boulevards, 30,000 bikes were counted in a single day.',
      'The first road race from one city to another started here in 1869.',
      'Protests stopped a plan to pave over its canal for a motorway.',
    ],
    facts: [
      { id: 'crimee', title: 'Pont de Crimée', on: ['Rue de Crimée'], text: 'The lift bridge on this street has gone up for boats since 1886. The one before it swung aside about 25 times a day.', source: 'Tourisme 93', url: 'https://uk.tourisme93.com/rue-de-crimee-lift-bridge.html' },
      { id: 'sparkle', title: 'Eiffel Tower', near: 'Tour Eiffel', within: 2600, text: 'After dark, 20,000 bulbs make the Eiffel Tower sparkle for five minutes at the start of every hour.', source: 'Tour Eiffel', url: 'https://www.toureiffel.paris/en/news/visit/what-time-does-eiffel-tower-light-and-sparkle' },
      { id: 'basin', title: 'Bassin de la Villette', near: 'start', within: 500, on: ['Quai de la Seine', 'Quai de la Loire', 'Avenue Jean Jaurès'], text: 'The largest artificial lake in Paris. Water first filled it on 2 December 1808.', source: 'Wikipedia', url: `${WIKI}Bassin_de_la_Villette` },
      { id: 'motorway', title: 'Almost a motorway', on: ['Quai de Valmy', 'Quai de Jemmapes', 'Rue Louis Blanc'], text: 'In the 1960s, a motorway of six to eight lanes was planned on top of Canal Saint-Martin. After many protests, the plan was dropped in 1971.', source: 'Ville de Paris', url: 'https://www.paris.fr/pages/le-canal-saint-martin-fete-ses-200-ans-32285' },
      { id: 'drained', title: 'What lies in the canal', on: ['Rue de Lancry', 'Rue de la Grange aux Belles', 'Rue des Vinaigriers', 'Boulevard de Magenta'], text: 'Every 10 to 15 years Canal Saint-Martin is drained. In 2016 people found about 300 tonnes of rubbish in it, with bikes, safes and a drone.', source: 'Ville de Paris', url: 'https://www.paris.fr/pages/le-canal-saint-martin-fete-ses-200-ans-32285' },
      { id: 'fayette', title: 'Rue La Fayette', on: ['Rue La Fayette'], text: 'You are not alone: on 18 September 2025, more than 18,000 cyclists rode along this street.', source: 'Ville de Paris', url: 'https://www.paris.fr/pages/journee-mondiale-du-velo-connaissez-vous-bien-la-petite-reine-parisienne-31329' },
      { id: 'record', title: 'The busiest of all', on: ['Boulevard de Sébastopol', 'Boulevard de Strasbourg', 'Rue Réaumur', 'Rue de Turbigo'], text: 'Boulevard de Sébastopol holds the city’s record: 30,000 bikes on one day, 18 September 2025.', source: 'Ville de Paris', url: 'https://www.paris.fr/pages/journee-mondiale-du-velo-connaissez-vous-bien-la-petite-reine-parisienne-31329' },
      { id: 'rivoli', title: 'Rue de Rivoli', on: ['Rue de Rivoli'], text: 'Named after a battle, now ruled by bikes: more than 26,000 cyclists came through on 18 September 2025.', source: 'Ville de Paris', url: 'https://www.paris.fr/pages/journee-mondiale-du-velo-connaissez-vous-bien-la-petite-reine-parisienne-31329' },
      { id: 'idea', title: 'Where the Tour was born', on: ['Rue du Faubourg Montmartre', 'Rue Cadet', 'Rue Drouot', 'Boulevard des Italiens', 'Rue de Provence'], text: 'The idea for the Tour de France came up in November 1902, in a newspaper’s office at 10 Rue du Faubourg Montmartre.', source: 'Wikipedia', url: `${WIKI}Tour_de_France` },
      { id: 'finish', title: 'Champs-Élysées', on: ['Avenue des Champs-Élysées'], text: 'The Tour de France first finished on this avenue in 1975.', source: 'Wikipedia', url: `${WIKI}Tour_de_France` },
      { id: 'sundial', title: 'A giant sundial', near: 'goal', within: 600, on: ['Rue Royale'], text: 'The obelisk is the oldest monument in Paris, more than 3,000 years old. It is also the pointer of a sundial, with its hours marked on the square.', source: 'Sortir à Paris', url: 'https://www.sortiraparis.com/en/what-to-visit-in-paris/history-heritage/articles/213294-did-you-know-3-anecdotes-about-the-place-de-la-concorde' },
      { id: 'bmx', title: 'Bikes in the air', near: 'goal', within: 900, on: ['Boulevard de la Madeleine', 'Place de la Madeleine'], text: 'At the 2024 Olympics, 24 BMX riders did their tricks on Place de la Concorde, in runs of 60 seconds.', source: 'UCI', url: 'https://www.uci.org/article/olympic-games-paris-2024-bmx-freestyle-park-on-the-main-stage-at-la-concorde/2B23CQvCll6nUrcPEdAFSC' },
      { id: 'bun', title: 'Croissant', treat: true, text: 'Its ancestor came from Vienna. Around 1839 the Austrian August Zang opened a bakery in Paris, and others soon copied his Kipferl.', source: 'Wikipedia', url: `${WIKI}August_Zang` },
      { id: 'slow', title: 'Faster than a car', text: 'In 2025, cars inside Paris drove 9.6 km/h on average.', source: 'Ville de Paris', url: 'https://www.paris.fr/pages/comment-se-sont-deplaces-les-parisiens-en-2025-35425' },
      { id: 'parking', title: 'Room for bikes', text: 'On its streets, Paris has more parking spaces for bikes than for cars: 136,510 against 119,623.', source: 'Ville de Paris', url: 'https://www.paris.fr/pages/comment-se-sont-deplaces-les-parisiens-en-2025-35425' },
      { id: 'work', title: 'To work', text: 'People who live in Paris go to work by bike more often than by car: 10.1% against 9%, in the census of 2022.', source: 'Ville de Paris', url: 'https://www.paris.fr/pages/comment-se-sont-deplaces-les-parisiens-en-2025-35425' },
      { id: 'rouen', title: 'Paris to Rouen', text: 'On 7 November 1869, the world’s first road race between two cities ran from Paris to Rouen. James Moore won it.', source: 'Wikipedia', url: `${WIKI}Cycling_in_Paris` },
      { id: 'plate', title: 'With a number plate', text: 'After a ban from 1869, velocipedes were allowed back on the streets of Paris in 1874. They needed a lantern, a bell and a number plate.', source: 'Wikipedia', url: `${WIKI}Cycling_in_Paris` },
      { id: 'hire', title: 'Vélib’', text: 'The city’s hire bikes started on 15 July 2007. In 2025 they were taken out 47.3 million times.', source: 'Ville de Paris', url: 'https://www.paris.fr/pages/comment-se-sont-deplaces-les-parisiens-en-2025-35425' },
    ],
    cards: [
      { id: 'work', big: '10.1%', title: 'Bikes overtook cars', text: 'In 2022, 10.1% of working Parisians went to work by bike and 9% by car. In 2015 it was 4.2% by bike and 12.3% by car.', source: 'Ville de Paris', url: 'https://www.paris.fr/pages/le-velo-poursuit-son-ascension-vers-les-sommets-35765' },
      { id: 'schools', big: '300', title: 'Streets given to children', text: 'Paris has calmed more than 300 streets in front of schools, many of them with barriers against cars. That is about half of its nursery and primary schools.', source: 'Ville de Paris, 2025', url: 'https://www.paris.fr/pages/57-nouvelles-rues-aux-ecoles-dans-paris-8197' },
      { id: 'demo', big: '1972', title: 'They asked for it early', text: 'In April 1972, hundreds of cyclists took over the streets of Paris. They wanted bike lanes and shared city bikes. Vélib’ came 35 years later.', source: 'INA', url: 'https://www.ina.fr/ina-eclaire-actu/velo-velorution-deplacement-bicyclette', also: { source: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/V%C3%A9lib%27' } },
      { id: 'quays', big: '43,000', title: 'From expressway to riverside', text: 'That many cars a day used the road along the Seine. Since 2016, its part from the Tuileries tunnel to Quai Henri-IV belongs to people on foot and on bikes.', source: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Voie_Georges-Pompidou' },
      { id: 'lines', big: '750 km', title: 'Bike lines like a metro', text: 'Cyclists’ clubs thought up a network of bike highways for the region, now being built with 11 lines. In April 2026, 359 of 750 km were open.', source: 'Région Île-de-France', url: 'https://www.iledefrance.fr/sites/default/files/2026-09/brochure-vif-juillet-2026_def_web.pdf' },
      { id: 'cars', big: '−60%', title: 'Where did the cars go?', text: 'Car traffic inside Paris fell by 60% from 2002 to 2025. Bike traffic rose by 47% from 2020 to 2025.', source: 'Ville de Paris', url: 'https://www.paris.fr/pages/comment-se-sont-deplaces-les-parisiens-en-2025-35425' },
      { id: 'busy', big: '15,596', title: 'The busiest of all', text: 'On an average day in 2025, that many bikes passed the counter on Boulevard de Sébastopol. That was 7% more than the year before.', source: 'Ville de Paris', url: 'https://www.paris.fr/pages/le-velo-poursuit-son-ascension-vers-les-sommets-35765' },
      { id: 'parking', big: '136,510', title: 'Room for bikes', text: 'On its streets, Paris had more parking spaces for bikes than for cars in 2025: 136,510 against 119,623.', source: 'Ville de Paris', url: 'https://www.paris.fr/pages/le-velo-poursuit-son-ascension-vers-les-sommets-35765' },
    ],
    services: {
      checked: '2026-12-28',
      list: [
        { name: 'Dance', what: 'E-bike subscription', url: 'https://dance.co/' },
        { name: 'Dott, Lime and Voi', what: 'Shared e-bikes, by the minute', url: 'https://www.paris.fr/pages/vehicules-partages-4541' },
        { name: 'Swapfiets', what: 'Bike and e-bike subscription', url: 'https://swapfiets.fr/en-FR/stores' },
        { name: 'Vélib’', what: 'The city’s hire bikes, at stations', url: 'https://www.velib-metropole.fr' },
      ],
    },
  },
  amsterdam: {
    hello: 'Hoi, Amsterdam!',
    hints: [
      'A bike path runs right through its most famous museum.',
      'In 1965, activists here gave away white bikes for everyone.',
      'Every year, up to 15,000 bikes are pulled out of its water.',
      'Its bike garage under water has room for 7,000.',
    ],
    facts: [
      { id: 'ring', title: 'A ring for bikes', near: 'start', within: 350, on: ['Marnixstraat', 'Weteringschans'], text: 'The street you ride on follows the old city wall. Since September 2026, bikes lead on it from Czaar Peterstraat to Haarlemmerplein.', source: 'Rodi', url: 'https://www.rodi.nl/amsterdam-noord/nieuws/506632/binnenring-na-tien-jaar-klaar-meer-ruimte-voor-fietsers-en-groen' },
      { id: 'sarphati', title: 'Sarphatistraat', on: ['Sarphatistraat'], text: 'Named after Samuel Sarphati, a doctor who made the city greener and larger. The first tram line ran here in 1875. Today cars are guests.', source: 'Wikipedia', url: `${WIKI}Sarphatistraat` },
      { id: 'frankendael', title: 'Frankendael', near: 'goal', within: 500, on: ['Middenweg'], text: 'A country house from the 17th century. In 1695 its owner named it after Frankenthal, where Protestants had found refuge.', source: 'Wikipedia', url: `${WIKI}Frankendael` },
      { id: 'jordaan', title: 'The slanted streets', near: 'Jordaan', within: 450, on: ['Rozengracht', 'Westerstraat', 'Elandsgracht'], text: 'The Jordaan was built from 1612 along old ditches and paths, so its streets lie at an angle. Six of its canals were filled in later.', source: 'Wikipedia', url: `${WIKI}Jordaan` },
      { id: 'skinny', title: 'The skinny bridge', on: ['Kerkstraat', 'Nieuwe Kerkstraat'], text: 'The Magere Brug over the Amstel is of wood and was opened by hand until 1994. Since 2003 only people on foot and on bikes may cross.', source: 'Wikipedia', url: `${WIKI}Magere_Brug` },
      { id: 'canals', title: 'Built for boats', on: ['Prinsengracht', 'Keizersgracht', 'Herengracht', 'Singel'], text: 'The city has more than 100 km of canals, about 90 islands and 1,500 bridges. Its canal ring has been World Heritage since 2010.', source: 'Wikipedia', url: `${WIKI}Canals_of_Amsterdam` },
      { id: 'gas', title: 'Culture instead of gas', near: 'Westerpark', within: 450, text: 'The Westergasfabriek made gas for the city until 1967. In 2003 it opened again as a park for culture.', source: 'Wikipedia', url: `${WIKI}Westergasfabriek` },
      { id: 'ndsm', title: 'A wharf without ships', near: 'NDSM', within: 600, text: 'Ships were built at NDSM until 1984. Then artists moved in, and one of its cranes became a hotel.', source: 'Wikipedia', url: `${WIKI}NDSM` },
      { id: 'vondel', title: 'Ten million guests', near: 'Vondelpark', within: 500, text: 'The Vondelpark opened in 1865 as Nieuwe Park. It has about 10 million visitors a year.', source: 'Wikipedia', url: `${WIKI}Vondelpark` },
      { id: 'ferry', title: 'Free, day and night', text: 'The ferries over the IJ cost nothing, and bikes ride along. The one to Buiksloterweg sails all night.', source: 'I amsterdam', url: 'https://www.iamsterdam.com/en/travel-stay/getting-around/ferry' },
      { id: 'ice', title: 'Through the car tunnel', text: 'When thick ice or a strike stops the ferries, one tube of the IJ tunnel is cleared for people on foot and on bikes.', source: 'Wikipedia', url: `${WIKI}Amsterdam_IJ_Ferries` },
      { id: 'under', title: 'Parked under water', text: 'A bike garage lies under the water in front of Centraal Station. It has room for 7,000 bikes.', source: 'Wikipedia', url: `${WIKI}Cycling_in_Amsterdam` },
      { id: 'masts', title: 'Boats in the night', on: ['Overtoom', 'Kinkerstraat', 'De Clercqstraat', 'Jan van Galenstraat'], text: 'Ships with masts above 6.90 m may only cross the city at night. On the Kostverlorenvaart, nine bridges open for them one after another.', source: 'Waternet', url: 'https://www.waternet.nl/en/service-and-contact/boating-in-amsterdam/standing-mast-route/' },
      { id: 'waffle', title: 'Stroopwafel', treat: true, text: 'The first ones were baked in Gouda. The oldest known recipe is from 1840, and only after 1870 did other cities bake them too.', source: 'Wikipedia', url: `${WIKI}Stroopwafel` },
      { id: 'owners', title: 'A bike for everyone', text: 'In 2015, about 850,000 people here owned 847,000 bikes.', source: 'Wikipedia', url: `${WIKI}Cycling_in_Amsterdam` },
      { id: 'crash', title: 'The trickiest corner', text: 'Since 2021, the crossing of Elandsgracht and Marnixstraat has had the most bike accidents in the city: 30 up to August 2026.', source: 'NH Nieuws', url: 'https://www.nhnieuws.nl/nieuws/362689/aantal-fietsongelukken-met-20-procent-toegenomen-de-meeste-op-kruising-elandsgracht' },
    ],
    cards: [
      { id: 'white', big: '50', also: { source: 'Wikipedia', url: `${WIKI}Luud_Schimmelpennink` }, title: 'The first shared bikes', text: 'In 1965 activists had an idea: white bikes, free for everyone. They painted 50 and left them on the streets. The police took them away, as they had no locks.', source: 'Wikipedia', url: `${WIKI}Provo_(movement)` },
      { id: 'murder', big: '1971', also: { source: '99% Invisible', url: 'https://99percentinvisible.org/episode/531-de-fiets-is-niets/' }, title: 'Stop de Kindermoord', text: 'In 1971, traffic killed 3,300 people in the Netherlands, more than 400 of them children. People all over the country blocked streets to demand safer ones.', source: 'CityChangers', url: 'https://citychangers.org/it-was-no-easy-ride/' },
      { id: 'riots', big: '1975', title: 'The road that never came', text: 'A metro and a four-lane road were to go through the old Nieuwmarkt area. After riots over its houses in March 1975, the plans were stopped and changed.', source: 'Utrecht University', url: 'https://www.uu.nl/en/research/urban-futures-studio/initiatives/mixed-classroom-techniques-of-futuring/mobility-museum-2050/nieuwmarkt-riots' },
      { id: 'museum', big: '10 years', also: { source: 'Fietsersbond', url: 'https://wiki.fietsersbondamsterdam.nl/_media/passage_rijks/kleine-geschiedenis-120530.pdf' }, title: 'Right through the museum', text: 'A bike path runs under the Rijksmuseum. It was closed for ten years of building works, and cyclists fought to get it back. In May 2013 they did.', source: 'Fox News', url: 'https://www.foxnews.com/world/hundreds-of-bicyclists-pour-through-amsterdam-national-museum-after-10-year-detour.amp' },
      { id: 'garage', big: '7,000', title: 'A bike garage under water', text: 'It lies below the water in front of Centraal Station and has room for 7,000 bikes. It opened in January 2023, and the first 24 hours are free.', source: 'NL Times', url: 'https://nltimes.nl/2023/01/25/amsterdams-largest-bicycle-parking-opens-central-station' },
      { id: 'fishing', big: '15,000', title: 'Fishing for bikes', text: 'Every year, the water authority pulls 12,000 to 15,000 bikes out of the canals with a claw on a crane. No other city is known to find more.', source: 'Guinness World Records', url: 'https://guinnessworldrecords.com/world-records/637317-most-bicycles-recovered-from-waterways-city' },
      { id: 'street', big: '2026', title: 'Ten years for one street', text: 'Bikes lead and cars are guests on the ring along the old city wall. The work took ten years and was finished in September 2026.', source: 'Rodi', url: 'https://www.rodi.nl/amsterdam-noord/nieuws/506632/binnenring-na-tien-jaar-klaar-meer-ruimte-voor-fietsers-en-groen' },
      { id: 'slow', big: '30 km/h', title: 'Slower is safer', text: 'Since December 2023, the limit is 30 km/h on 80% of the roads. On those that changed, accidents with motor vehicles fell by 11% within a year.', source: 'NL Times', url: 'https://nltimes.nl/2025/06/27/amsterdam-road-safety-increased-lowering-speed-limit-30-kmh' },
      { id: 'mayor', big: '8 years', title: 'The youngest bike mayor', text: 'In 2018 the city chose the world’s first junior bicycle mayor. Lotta Crok was eight years old.', source: 'BYCS', url: 'https://bycs.org/worlds-first-junior-bicycle-mayor-elected-in-amsterdam/' },
      { id: 'share', big: '35%', title: 'The most used of all', text: 'On an average workday in 2017, people who live here made 35% of their trips by bike, more than by any other means.', source: 'City of Amsterdam', url: 'https://openresearch.amsterdam/image/2020/7/15/6_mobiliteit_2019_staat_van_de_stad_x_4.pdf' },
      { id: 'ferry', big: '€0', title: 'A ferry is a bike path too', text: 'Ferries carry people and bikes over the IJ for free. The one to Buiksloterweg runs all day and all night.', source: 'I amsterdam', url: 'https://www.iamsterdam.com/en/travel-stay/getting-around/ferry' },
    ],
    services: {
      checked: '2026-12-28',
      list: [
        { name: 'Donkey Republic', what: 'Shared bikes, by app', url: 'https://www.donkey.bike/cities/amsterdam/' },
        { name: 'OV-fiets', what: 'Hire bikes at stations, by the day', url: 'https://www.ns.nl/producten/deur-tot-deur/ov-fiets/amsterdam-centraal-stationsplein' },
        { name: 'Swapfiets', what: 'Bike and e-bike subscription', url: 'https://swapfiets.nl/en-NL/amsterdam' },
      ],
    },
  },
};

const REST = 40; // seconds between two facts
const EVERY = 0.4; // seconds between looks around

// Knows what there is to tell about where the bike is. While roaming that comes along the way, after a race at the finish.
export class Guide {
                                                                                                                                                          

  constructor(city      , known = []) {
    this.city = city;
    this.list = FACTS[city.of].facts.filter((f) => !(city.secret && f.near === 'goal')); // the goal stays a secret
    this.known = new Set(known);
    this.restart();
  }

  restart() {
    this.told = new Set     (); // on this ride
    this.wait = 6;
    this.ate = false;
    this.look = 0;
  }

  get found() {
    return this.list.filter((f) => this.known.has(f.id));
  }

  // The fact for this moment, or null. New ones come before those the player knows. dt is in real seconds.
  next(dt        , spot, street        , ate = false) {
    this.wait -= dt;
    this.look -= dt;
    this.ate ||= ate;
    if (this.wait > 0 || this.look > 0) return null;
    this.look = EVERY;
    const fits = this.list.filter((f) => !this.told.has(f.id) && (this.here(f, spot, street) || (this.ate && f.treat)));
    const fact = fits.find((f) => !this.known.has(f.id)) ?? fits[0];
    if (!fact) return null;
    this.told.add(fact.id);
    this.known.add(fact.id);
    this.wait = REST;
    return fact;
  }

  // One fact for a finished ride: something new it passed, or else something new about the city
  along(route       , ate) {
    const passed = new Set     ();
    for (let d = 0; d < route.length; d += 25) {
      const [spot, { street }] = [route.point(d), route.legAt(d)];
      for (const f of this.list) if (this.here(f, spot, street)) passed.add(f);
    }
    const fresh = this.list.filter((f) => !this.known.has(f.id));
    const loose = (f) => !f.on && !f.near && !f.lane && !f.treat;
    const fact = this.any(fresh.filter((f) => passed.has(f) || (ate && f.treat))) ?? this.any(fresh.filter(loose)) ?? this.any([...passed]) ?? this.any(this.list.filter(loose));
    this.known.add(fact.id);
    return fact;
  }

  any(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  here(fact, spot, street        ) {
    if (street && (fact.on?.includes(street.name) || (fact.lane && street.lane === 'street'))) return true;
    if (!fact.near) return false;
    const at = this.where(fact.near);
    return Boolean(at) && Math.hypot(at[0] - spot.x, at[1] - spot.y) < fact.within;
  }

  where(place) {
    const { city } = this;
    if (place === 'start' && city.secret) return null;
    if (city.ends[place]) return city.nodes[city.ends[place][1]];
    return city.places.find((p) => p[0] === place)?.slice(1);
  }

  // Where to look for a fact that is still missing
  clue(fact) {
    if (fact.treat) return `Eat a ${this.city.treatName}`;
    if (fact.lane) return 'Ride on a bicycle street';
    if (fact.on) return `Ride on ${fact.on[0]}`;
    if (fact.near === 'start' || fact.near === 'goal') return `Ride to ${this.city.ends[fact.near][0]}`;
    return fact.near ? `Ride past ${fact.near}` : 'Finish a ride';
  }
}
