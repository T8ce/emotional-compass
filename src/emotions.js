// Source: The Periodic Table of Emotions V1, Arilia J. Winn. Rows: [no, symbol, name, state]
const S = { S: 'SOLID', L: 'LIQUID', G: 'GAS', U: 'UNKNOWN' }
const T = {
  Joy: [[1,'Jo','Joy','G'],[6,'Ha','Happiness','L'],[7,'Am','Amusement','G'],[8,'De','Delight','G'],[15,'El','Elation','G'],[16,'Gr','Gratitude','L'],[34,'Ex','Excitement','G']],
  Anger: [[3,'An','Anger','G'],[11,'Ir','Irritation','G'],[19,'Fr','Frustration','L'],[37,'Re','Resentment','S'],[55,'Ra','Rage','G'],[87,'Fu','Fury','G']],
  Fear: [[4,'Fe','Fear','G'],[12,'Ax','Anxiety','G'],[20,'Dr','Dread','S'],[38,'Pn','Panic','G'],[56,'Te','Terror','G'],[88,'Ap','Apprehension','G']],
  Love: [[21,'Lv','Love','L'],[22,'Af','Affection','L'],[23,'Tn','Tenderness','L'],[24,'Co','Compassion','L'],[25,'Pa','Passion','G'],[26,'Ds','Desire','G'],[27,'At','Attraction','G'],[28,'Lo','Longing','S'],[29,'Ro','Romance','L'],[30,'Cp','Compersion','L'],
    [39,'Ad','Adoration','L'],[40,'Fo','Fondness','L'],[41,'Dv','Devotion','S'],[42,'In','Infatuation','G'],[43,'Yr','Yearning','S'],[44,'Ch','Cherishing','L'],[45,'Em','Empathy','L'],[46,'Sy','Sympathy','L'],[47,'Wm','Warmth','L'],[48,'Kn','Kinship','S'],
    [72,'Cr','Caring','L'],[73,'Cl','Closeness','L'],[74,'Cn','Connection','L'],[75,'Be','Belonging','S'],[76,'It','Intimacy','L'],[77,'Ly','Loyalty','S'],[78,'Dc','Dedication','S'],[79,'Dt','Doting','L'],[80,'Bv','Benevolence','L'],
    [104,'Wt','Wanting','G'],[105,'Ls','Lovesickness','S'],[106,'Lt','Lust','G'],[107,'Pr','Protectiveness','S'],[108,'Gn','Gentleness','L'],[109,'So','Solicitude','L'],[110,'En','Endearment','L'],[111,'Cm','Comradery','S'],[112,'Rv','Reverence','S']],
  Sadness: [[13,'Sd','Sadness','L'],[31,'Sr','Sorrow','L'],[49,'Gf','Grief','S'],[50,'Me','Melancholy','S'],[81,'Ln','Loneliness','S'],[82,'Dp','Disappointment','L'],[83,'Hp','Hopelessness','S'],[84,'Sp','Despair','S'],[113,'Hb','Heartbreak','S'],[114,'Dj','Dejection','S'],[115,'Ec','Emptiness','S'],[116,'Fl','Forlornness','S']],
  Surprise: [[5,'Su','Surprise','G'],[14,'Wo','Wonder','L'],[32,'Sk','Shock','G'],[33,'Az','Amazement','G'],[51,'As','Astonishment','G'],[52,'St','Startlement','G']],
  Disgust: [[9,'Di','Disgust','G'],[17,'Av','Aversion','L'],[35,'Ru','Revulsion','G'],[53,'Rp','Repulsion','L'],[85,'Ct','Contempt','S'],[117,'Ab','Abhorrence','S']],
  Trust: [[2,'Tr','Trust','S'],[10,'Pe','Peace','L'],[18,'Se','Security','S'],[36,'Cf','Confidence','S'],[54,'Ac','Acceptance','L'],[86,'Rs','Reassurance','L'],[118,'Sa','Safety','S']],
  Shame: [[57,'Sm','Shame','S'],[58,'Gu','Guilt','S'],[59,'Eb','Embarrassment','G'],[60,'Hu','Humiliation','S'],[61,'Rm','Remorse','L'],[62,'Rg','Regret','S'],[63,'Mt','Mortification','G'],[64,'Sc','Self-consciousness','G'],[65,'Id','Inadequacy','S'],[66,'Wl','Worthlessness','S'],[67,'Db','Self-doubt','S'],[68,'Sf','Self-reproach','S'],[69,'Rj','Rejection','S'],[70,'Eg','Exposure','U'],[71,'Cg','Chagrin','L']],
  Anticipation: [[89,'Aa','Anticipation','G'],[90,'Ho','Hope','L'],[91,'Cu','Curiosity','G'],[92,'Ea','Eagerness','G'],[93,'Ep','Expectation','L'],[94,'Op','Optimism','L'],[95,'Ar','Aspiration','L'],[96,'Im','Impatience','G'],[97,'Ss','Suspense','G'],[98,'Fa','Fascination','G'],[99,'Is','Inspiration','G'],[100,'Mv','Motivation','G'],[101,'Vi','Vigilance','G'],[102,'Rd','Readiness','S'],[103,'Un','Uncertainty','U']],
}

export const EMOTION_LIST = Object.entries(T).flatMap(([category, rows]) =>
  rows.map(([no, symbol, name, s]) => ({ no, symbol, name, category, state: S[s] })))
export const BY_NO = Object.fromEntries(EMOTION_LIST.map((e) => [e.no, e]))
export const BY_NAME = Object.fromEntries(EMOTION_LIST.map((e) => [e.name, e]))
if (EMOTION_LIST.length !== 118) console.warn('Emotion dataset should have 118 rows')

export const STATES = {
  SOLID:   { label: 'Solid',   traits: 'Dense, heavy, deeply rooted or persistent, and can be hard to move through.', approach: 'Soften or dissolve' },
  LIQUID:  { label: 'Liquid',  traits: 'Fluid. It flows, adapts and changes with circumstances.', approach: 'Allow, redirect, or contain' },
  GAS:     { label: 'Gas',     traits: 'Expansive. It can creep in unnoticed, spread rapidly or erupt suddenly.', approach: 'Ground, channel, or regulate' },
  UNKNOWN: { label: 'Unknown', traits: 'Undetermined. Its expression is unpredictable, variable or hard to classify.', approach: 'Observe, investigate and understand' },
}
