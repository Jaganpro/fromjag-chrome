import type { RGB, TerroirName } from '../types';
import { PIGMENTS } from '../palette';

/**
 * Curated connoisseur catalog for "Jag" — rotating engraved study-plate captions
 * across all 6 living Renaissance activities (Champagne, Burgundy/Chablis/Italy,
 * Bikram 26 & 2 Hot Yoga, Argentine Tango, Italian & French Culinary,
 * and Grand Cru Travel).
 *
 * Edit or extend any list here to personalize what rotates through the garden.
 */

export interface ActivityCaptionEntry {
  title: string;
  detail: string;
  /** Optional liquid tint override for wine-pour studies (ruby Pinot/Nebbiolo vs pale-gold Chardonnay) */
  wineColor?: RGB;
}

const RUBY_PINOT: RGB = PIGMENTS.plum;
const GARNET_NEBBIOLO: RGB = PIGMENTS.crimson;
const GOLD_CHARDONNAY: RGB = PIGMENTS.buttercup;

export const CHAMPAGNE_CATALOG: ActivityCaptionEntry[] = [
  {
    title: 'Champagne Salon · Cuvée ‘S’ Le Mesnil',
    detail: 'Le Mesnil-sur-Oger Grand Cru · 100% Chardonnay · Sister House of Delamotte',
  },
  {
    title: 'Champagne Delamotte · Blanc de Blancs Millésimé',
    detail: 'Le Mesnil-sur-Oger Grand Cru · Pure Côte des Blancs Chalk',
  },
  {
    title: 'Champagne Jacques Selosse · Substance',
    detail: 'Avize Grand Cru · Blanc de Blancs · Solera 1986',
  },
  {
    title: 'Champagne Krug · Clos du Mesnil',
    detail: '1.84 ha Walled Vineyard · Le Mesnil-sur-Oger Grand Cru',
  },
  {
    title: 'Champagne Krug · Clos d’Ambonnay',
    detail: '0.68 ha Walled Pinot Noir · Ambonnay Grand Cru',
  },
  {
    title: 'Champagne Egly-Ouriet · Les Crayères',
    detail: 'Ambonnay Grand Cru · Old-Vine Blanc de Noirs',
  },
  {
    title: 'Champagne Ulysse Collin · Les Pierrières',
    detail: 'Congy · Single-Parcel Blanc de Blancs · Flint & Chalk',
  },
  {
    title: 'Cédric Bouchard · Roses de Jeanne',
    detail: 'Côte des Bar · Single-Parcel · Single-Vintage',
  },
  {
    title: 'Taittinger · Comtes de Champagne',
    detail: 'Côte des Blancs Grands Crus · Blanc de Blancs',
  },
  {
    title: 'Louis Roederer · Cristal Vinothèque',
    detail: 'Reims · Extended Lees · Late-Disgorged Icon',
  },
];

export const BURGUNDY_CATALOG: ActivityCaptionEntry[] = [
  {
    title: 'Domaine de la Romanée-Conti · Romanée-Conti',
    detail: 'Vosne-Romanée · 1.81 ha Monopole · Grand Cru',
    wineColor: RUBY_PINOT,
  },
  {
    title: 'Domaine de la Romanée-Conti · La Tâche',
    detail: 'Vosne-Romanée · 6.06 ha Monopole · Grand Cru',
    wineColor: RUBY_PINOT,
  },
  {
    title: 'Domaine Georges Roumier · Les Amoureuses',
    detail: 'Chambolle-Musigny 1er Cru · Silk & Limestone Lace',
    wineColor: RUBY_PINOT,
  },
  {
    title: 'Domaine Georges Roumier · Musigny',
    detail: 'Chambolle-Musigny Grand Cru · Ultra-Rare 0.1 ha Parcel',
    wineColor: RUBY_PINOT,
  },
  {
    title: 'Domaine Armand Rousseau · Chambertin',
    detail: 'Gevrey-Chambertin Grand Cru · Benchmark Pinot Noir',
    wineColor: RUBY_PINOT,
  },
  {
    title: 'Domaine Leroy · Musigny',
    detail: 'Côte de Nuits · Biodynamic Grand Cru Icon',
    wineColor: RUBY_PINOT,
  },
  {
    title: 'Domaine Coche-Dury · Meursault Les Perrières',
    detail: 'Côte de Beaune 1er Cru · Flint, Hazelnut & Chalk',
    wineColor: GOLD_CHARDONNAY,
  },
  {
    title: 'Domaine Leflaive · Chevalier-Montrachet',
    detail: 'Puligny-Montrachet Grand Cru · High-Slope Limestone',
    wineColor: GOLD_CHARDONNAY,
  },
];

export const CHABLIS_CATALOG: ActivityCaptionEntry[] = [
  {
    title: 'Domaine François Raveneau · Chablis Les Clos',
    detail: 'Grand Cru · Kimmeridgian Oyster-Shell Limestone',
    wineColor: GOLD_CHARDONNAY,
  },
  {
    title: 'Domaine Vincent Dauvissat · Chablis Les Preuses',
    detail: 'Grand Cru · Saline Precision & White-Chalk Tension',
    wineColor: GOLD_CHARDONNAY,
  },
  {
    title: 'Domaine Coche-Dury · Meursault Les Perrières',
    detail: 'Côte de Beaune 1er Cru · Flint, Hazelnut & Chalk',
    wineColor: GOLD_CHARDONNAY,
  },
  {
    title: 'Domaine Leflaive · Chevalier-Montrachet',
    detail: 'Puligny-Montrachet Grand Cru · High-Slope Limestone',
    wineColor: GOLD_CHARDONNAY,
  },
];

export const ITALY_WINE_CATALOG: ActivityCaptionEntry[] = [
  {
    title: 'Giacomo Conterno · Barolo Monfortino Riserva',
    detail: 'Monforte d’Alba · Francia Vineyard · 100% Nebbiolo',
    wineColor: GARNET_NEBBIOLO,
  },
  {
    title: 'Bruno Giacosa · Barolo Falletto Le Rocche Riserva',
    detail: 'Serralunga d’Alba · Red Label · Classical Nebbiolo',
    wineColor: GARNET_NEBBIOLO,
  },
  {
    title: 'Bartolo Mascarello · Barolo',
    detail: 'Barolo · Traditional Multi-Cru Blend · Artist Label',
    wineColor: GARNET_NEBBIOLO,
  },
  {
    title: 'Giuseppe Rinaldi · Barolo Brunate',
    detail: 'La Morra & Barolo · Large Slavonian Oak · Nebbiolo',
    wineColor: GARNET_NEBBIOLO,
  },
  {
    title: 'G.B. Burlotto · Barolo Monvigliero',
    detail: 'Verduno · Whole-Cluster · Rose Petal & Blood Orange',
    wineColor: GARNET_NEBBIOLO,
  },
  {
    title: 'Giuseppe Mascarello · Barolo Monprivato',
    detail: 'Castiglione Falletto · 6.13 ha Monopole · Calcareous Marl',
    wineColor: GARNET_NEBBIOLO,
  },
  {
    title: 'Soldera · Case Basse Brunello di Montalcino',
    detail: 'Tuscany · Sangiovese Grosso · Ethereal Purity',
    wineColor: GARNET_NEBBIOLO,
  },
  {
    title: 'Biondi-Santi · Brunello di Montalcino Riserva',
    detail: 'Il Greppo · Montalcino · Century-Worthy Sangiovese',
    wineColor: GARNET_NEBBIOLO,
  },
];

/**
 * Full authentic Bikram 26 & 2 Hot Yoga sequence (105°F · 40% Humidity),
 * opening with Dandayamana Dhanurasana (Standing Bow Pulling Pose) in still mode.
 */
export const BIKRAM_YOGA_CATALOG: ActivityCaptionEntry[] = [
  {
    title: 'Dandayamana Dhanurasana · Standing Bow Pulling Pose',
    detail: 'Bikram 26 & 2 · 105°F · 40% Humidity · Spine & Cardiovascular Surge',
  },
  {
    title: 'Pranayama · Standing Deep Breathing',
    detail: 'Bikram 26 & 2 · 105°F · 40% Humidity · Expansion & Heat',
  },
  {
    title: 'Ardha Chandrasana & Pada Hastasana',
    detail: 'Half Moon & Hands-to-Feet · Lateral Spine · 105°F',
  },
  {
    title: 'Utkatasana · Awkward Pose',
    detail: 'Bikram 26 & 2 · Three-Part Strength & Focus · 105°F',
  },
  {
    title: 'Garudasana · Eagle Pose',
    detail: 'Bikram 26 & 2 · Compression & Joint Release · 105°F',
  },
  {
    title: 'Dandayamana Janushirasana · Standing Head-to-Knee',
    detail: 'Bikram 26 & 2 · Locked Knee & Stillness · 105°F',
  },
  {
    title: 'Tuladandasana · Balancing Stick',
    detail: 'Bikram 26 & 2 · Ten-Second Full-Body Alignment · 105°F',
  },
  {
    title: 'Dandayamana Bibhaktapada Paschimottanasana',
    detail: 'Standing Separate-Leg Stretching · 105°F · 40% Humidity',
  },
  {
    title: 'Trikanasana · Triangle Pose',
    detail: 'Bikram 26 & 2 · Marriage of Heart & Lungs · 105°F',
  },
  {
    title: 'Dandayamana Bibhaktapada Janushirasana',
    detail: 'Standing Separate-Leg Head-to-Knee · 105°F · 40% Humidity',
  },
  {
    title: 'Tadasana · Tree Pose',
    detail: 'Bikram 26 & 2 · Rooted Balance & Hip Opening · 105°F',
  },
  {
    title: 'Padangustasana · Toe Stand',
    detail: 'Bikram 26 & 2 · Patellar Focus & Poise · 105°F',
  },
  {
    title: 'Savasana · Dead Body Pose',
    detail: 'Bikram 26 & 2 · Active Stillness & Heart Recovery · 105°F',
  },
  {
    title: 'Pavanamuktasana · Wind-Removing Pose',
    detail: 'Bikram 26 & 2 · Hip & Digestive Compression · 105°F',
  },
  {
    title: 'Bhujangasana · Cobra Pose',
    detail: 'Bikram 26 & 2 · Lower-Spine Extension · 105°F',
  },
  {
    title: 'Salabhasana · Locust Pose',
    detail: 'Bikram 26 & 2 · Upper-Back & Arm Strength · 105°F',
  },
  {
    title: 'Poorna Salabhasana · Full Locust',
    detail: 'Bikram 26 & 2 · Mid-Spine Lift & Flight · 105°F',
  },
  {
    title: 'Dhanurasana · Floor Bow',
    detail: 'Bikram 26 & 2 · Deep Backbend & Chest Opening · 105°F',
  },
  {
    title: 'Supta Vajrasana · Fixed Firm Pose',
    detail: 'Bikram 26 & 2 · Deep Knee & Ankle Circulation · 105°F',
  },
  {
    title: 'Ardha Kurmasana · Half Tortoise',
    detail: 'Bikram 26 & 2 · Maximum Restorative Lengthening · 105°F',
  },
  {
    title: 'Ustrasana · Camel Pose',
    detail: 'Bikram 26 & 2 · Deepest Backbend & Heart Open · 105°F',
  },
  {
    title: 'Sasangasana · Rabbit Pose',
    detail: 'Bikram 26 & 2 · Full Forward Spine Stretch · 105°F',
  },
  {
    title: 'Janushirasana & Paschimottanasana',
    detail: 'Head-to-Knee & Intense Floor Stretch · 105°F · 40% Humidity',
  },
  {
    title: 'Ardha Matsyendrasana · Spine-Twisting Pose',
    detail: 'Bikram 26 & 2 · Full Vertebral Rotation · 105°F',
  },
  {
    title: 'Kapalabhati in Vajrasana · Blowing in Firm Pose',
    detail: 'Bikram 26 & 2 · Breath of Fire · 105°F · 40% Humidity',
  },
  {
    title: 'Final Savasana · Complete Stillness',
    detail: 'Bikram 26 & 2 · 105°F · 40% Humidity · Integration & Calm',
  },
];

export const TANGO_CATALOG: ActivityCaptionEntry[] = [
  {
    title: 'Ocho Cortado · The Cut Figure-Eight',
    detail: 'Close Embrace · Syncopated Rebound & Pivot',
  },
  {
    title: 'Sacada Atrás · Back Displacement',
    detail: 'Dissociation, Axis & Stepping into the Free Leg’s Space',
  },
  {
    title: 'Ochos Adelante y Atrás · Pivoted Figure-Eights',
    detail: 'San Telmo · Spiral Torso Dissociation & Cadencia',
  },
  {
    title: 'Boleo Alto & Bajo · Whipped Leg Arc',
    detail: 'Pivot Interruption · Suspended Momentum & Grace',
  },
  {
    title: 'Gancho · Interlaced Leg Hook',
    detail: 'Precision Timing · Elastic Wrap Around the Partner’s Axis',
  },
  {
    title: 'Volcada · Off-Axis Leaning Arc',
    detail: 'Shared Center · Suspended Tilt & Sweeping Floor Trace',
  },
  {
    title: 'Colgada · Counter-Balanced Orbit',
    detail: 'Shared Centrifugal Axis · Dynamic Spinning Balance',
  },
  {
    title: 'Enrosque & Molinete · Corkscrew Giro',
    detail: 'Leader’s Coiled Pivot Inside the Follower’s Grapevine',
  },
  {
    title: 'Barrida & Arrastre · The Sweep & Drag',
    detail: 'Foot-to-Foot Dialogue · Guiding the Free Foot Across Wood',
  },
  {
    title: 'Parada, Mordita & Pasada · Stop & Step-Over',
    detail: 'Musical Suspension · Sandwich & Follower’s Adorno',
  },
];

/**
 * Classic Italian & French gastronomy (Piedmont, Lombardy, Tuscany, Rome,
 * Burgundy, Jura, Paris & Provence).
 */
export const CULINARY_CATALOG: ActivityCaptionEntry[] = [
  {
    title: 'Poulet à la Moutarde de Dijon',
    detail: 'Braised Thighs · White Burgundy, Crème Fraîche & Tarragon',
  },
  {
    title: 'Tajarin al Tartufo Bianco d’Alba',
    detail: '40-Egg-Yolk Piedmontese Pasta · Brown Butter & White Truffle',
  },
  {
    title: 'Boeuf Bourguignon',
    detail: 'Côte de Nuits Pinot Noir Braise · Pearl Onions & Lardons',
  },
  {
    title: 'Agnolotti del Plin',
    detail: 'Langhe Pinched Veal Pasta · Roast Jus & Crispy Sage',
  },
  {
    title: 'Sole Meunière',
    detail: 'Dover Sole · Noisette Brown Butter, Lemon & Parsley',
  },
  {
    title: 'Risotto alla Milanese',
    detail: 'Aged Carnaroli · Saffron Threads · Bone Marrow & Parmigiano 36m',
  },
  {
    title: 'Coq au Vin Jaune & Morilles',
    detail: 'Jura Vin Jaune Reduction · Wild Morels & Crème',
  },
  {
    title: 'Cacio e Pepe',
    detail: 'Tonnarelli · Pecorino Romano DOP & Cracked Tellicherry Pepper',
  },
  {
    title: 'Steak au Poivre',
    detail: 'Crushed Black Peppercorn Crust · Cognac Flambé & Pan Jus',
  },
  {
    title: 'Bistecca alla Fiorentina',
    detail: 'Chianina Over Oak Embers · Tuscan Olive Oil & Sea Salt',
  },
  {
    title: 'Blanquette de Veau',
    detail: 'Velvety Veal Stew · Crème, Pearl Onions & Button Mushrooms',
  },
  {
    title: 'Ossobuco alla Milanese',
    detail: 'Slow-Braised Veal Shank · Citrus Gremolata',
  },
  {
    title: 'Brasato al Barolo',
    detail: 'Piedmontese Beef Braised in Aged Nebbiolo · Soft Polenta',
  },
  {
    title: 'Canard à l’Orange',
    detail: 'Crisp-Skinned Duck · Bitter Seville Gastrique & Roast Jus',
  },
  {
    title: 'Vitello Tonnato',
    detail: 'Piedmontese Roast Veal · Silky Tuna-Caper Emulsion',
  },
  {
    title: 'Bouillabaisse Marseillaise',
    detail: 'Saffron-Fennel Rockfish Broth · Rouille & Toasted Baguette',
  },
];

export const TRAVEL_CATALOG: ActivityCaptionEntry[] = [
  {
    title: 'Route des Grands Crus · Côte de Nuits',
    detail: 'Gevrey-Chambertin · Chambolle-Musigny · Vosne-Romanée',
  },
  {
    title: 'Le Mesnil-sur-Oger & Avize · Côte des Blancs',
    detail: 'Chalk Cellars of Salon, Delamotte & Jacques Selosse',
  },
  {
    title: 'Le Langhe · Barolo to Monforte d’Alba',
    detail: 'Serralunga d’Alba · Castiglione Falletto · La Morra',
  },
  {
    title: 'Chablis · Grand Cru Hill',
    detail: 'Les Clos · Les Preuses · Kimmeridgian Limestone',
  },
  {
    title: 'San Telmo & Palermo · Buenos Aires',
    detail: 'Midnight Milongas · Wood Floors · Live Bandoneón',
  },
  {
    title: 'Chettinad & Kumbakonam (செட்டிநாடு · கும்பகோணம்)',
    detail: 'Karaikudi Mansions · Brass Filter Kaapi · Temple Towns',
  },
  {
    title: 'Alba & Val d’Orcia · Italy',
    detail: 'Autumn White Truffles · Sangiovese Hills · Slow Tables',
  },
];

/**
 * Returns the terroir-tuned wine rotation deck for the Grand Cru Pour cameo.
 * Burgundy leads with Côte de Nuits/Beaune; Piedmont leads with Barolo/Brunello;
 * Chablis leads with Raveneau/Dauvissat & Grand Cru whites; Champagne cycles all icons!
 */
export function getWineCatalogForTerroir(terroir: TerroirName): ActivityCaptionEntry[] {
  if (terroir === 'piedmont') {
    return [...ITALY_WINE_CATALOG, ...BURGUNDY_CATALOG.slice(0, 4)];
  }
  if (terroir === 'chablis') {
    return [...CHABLIS_CATALOG, ...BURGUNDY_CATALOG.slice(0, 4)];
  }
  if (terroir === 'champagne') {
    return [...BURGUNDY_CATALOG.slice(0, 5), ...ITALY_WINE_CATALOG.slice(0, 4), ...CHABLIS_CATALOG.slice(0, 2)];
  }
  // Default Burgundy: leads with DRC, Roumier, Rousseau, Leroy, Coche-Dury, Leflaive, then Italy & Chablis!
  return [...BURGUNDY_CATALOG, ...ITALY_WINE_CATALOG.slice(0, 4), ...CHABLIS_CATALOG.slice(0, 2)];
}
