// name, lat, lon, owner (G Germany, F Finland, R Romania, H Hungary, S Soviet, X off-map), flags
export const SEEDS = `
East Prussia|54.9|21.2|G|src
Suwalki|54.1|22.6|G
Warsaw|52.7|21.0|G|src
Siedlce|52.0|22.5|G
Lublin|51.2|22.7|G|src
Rzeszow|50.0|22.0|G
Hungary|48.0|21.8|H|src
Iasi|47.0|26.7|R|src
Galati|45.2|27.9|R
Helsinki|61.0|25.3|F|src
Finnish Karelia|62.2|29.8|F
Kaunas|55.2|23.8|S
Vilnius|54.6|25.6|S
Riga|56.9|24.3|S
Daugavpils|56.0|26.7|S
Tallinn|58.9|25.6|S
Pskov|57.7|28.6|S
Luga|58.9|29.3|S
Leningrad|59.9|30.5|S|obj
Vyborg|60.8|29.2|S
Petrozavodsk|61.7|34.0|S
Tikhvin|59.7|33.6|S
Novgorod|58.5|31.4|S
Demyansk|57.5|32.6|S
Velikiye Luki|56.3|30.6|S
Rzhev|56.4|34.0|S
Kalinin|57.1|36.2|S
Bialystok|53.1|23.2|S
Grodno|53.8|24.4|S
Brest|52.1|24.1|S
Baranovichi|53.1|26.0|S
Minsk|54.0|27.7|S|obj
Pinsk Marshes|52.0|27.0|S|marsh
Bobruisk|53.0|29.2|S
Polotsk|55.5|28.6|S
Vitebsk|55.2|30.4|S
Mogilev|54.0|30.4|S
Gomel|52.3|30.9|S
Smolensk|54.8|32.2|S|obj
Roslavl|53.8|33.0|S
Vyazma|55.3|34.4|S
Bryansk|53.0|34.3|S
Kaluga|54.4|36.2|S
Moscow|55.8|37.6|S|obj,src
Tula|54.0|37.7|S
Orel|52.8|36.2|S
Yaroslavl|57.8|39.6|S|src
Vladimir|56.0|40.3|S|src
Lvov|49.7|24.2|S
Lutsk|50.8|25.6|S
Zhitomir|50.4|28.4|S
Vinnitsa|48.9|27.9|S
Kiev|50.5|30.6|S|obj
Uman|48.7|30.4|S
Kishinev|46.9|28.9|S
Odessa|46.7|30.8|S|obj
Chernigov|51.5|31.6|S
Konotop|51.2|33.4|S
Cherkassy|49.3|32.4|S
Poltava|49.7|34.4|S
Nikolaev|47.3|32.6|S
Dnepropetrovsk|48.4|35.0|S
Zaporozhye|47.0|35.6|S
Crimea|45.1|34.2|S|obj
Kharkov|50.0|36.4|S|obj
Kursk|51.7|36.3|S
Stalino|48.0|37.9|S
Rostov|47.3|39.9|S|obj,src
Voronezh|51.6|39.4|S|src
Millerovo|49.2|40.0|S|src
Germany|52.5|18.2|X
Silesia|50.3|19.2|X
Slovakia|49.0|19.8|X
Yugoslavia|45.2|20.6|X
Bucharest|44.3|25.3|X
Sweden|60.0|17.0|X
North Finland|67.5|26.0|X
Kajaani|64.2|28.2|F
Medvezhyegorsk|63.1|34.6|S
Belomorsk|64.6|35.0|S|src
Vologda|59.4|39.6|S|src
Arkhangelsk|64.8|40.5|X
Kuban|45.3|39.2|X
Caucasus|44.0|41.5|X
`.trim().split('\n').map(l=>{const [name,lat,lon,owner,flags]=l.split('|');return {name,lat:+lat,lon:+lon,owner,flags:(flags||'').split(',').filter(Boolean)};});
export const LAKES = { // rough outlines [lon,lat]
 Ladoga:[[31.0,59.95],[31.9,60.15],[32.8,60.4],[32.95,60.8],[32.6,61.15],[31.7,61.55],[30.7,61.7],[29.9,61.2],[30.1,60.7],[30.9,60.35]],
 Onega:[[35.3,60.9],[36.2,61.1],[36.4,61.6],[35.6,62.2],[34.9,62.6],[34.5,62.2],[34.9,61.6],[35.0,61.2]],
 Peipus:[[27.4,57.85],[28.1,57.9],[28.1,58.3],[27.6,58.6],[27.9,59.0],[27.2,59.0],[27.0,58.6],[27.3,58.2]],
};
export const RIVERS = {
 Dnieper:[[33.7,55.6],[32.05,54.8],[30.4,54.5],[30.35,53.9],[30.05,53.1],[30.4,52.4],[30.55,51.2],[30.55,50.45],[31.5,49.75],[32.05,49.45],[33.4,49.07],[34.6,48.6],[35.05,48.45],[35.15,47.85],[34.4,47.57],[33.4,47.0],[32.6,46.63],[32.2,46.5]],
 Dvina:[[32.9,56.6],[31.2,55.9],[30.2,55.2],[28.8,55.5],[27.6,55.75],[26.5,55.9],[25.6,56.5],[24.6,56.75],[24.1,56.95],[24.03,57.05]],
};
