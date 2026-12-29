// Dinámica del vehículo. Eje local: +x derecha, +y arriba, -z hacia delante. SI en todo.
import { SURF } from './track.js';
const G = 9.81, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const curve = (c, x) => { if (x <= c[0][0]) return c[0][1]; for (let i = 1; i < c.length; i++) if (x <= c[i][0]) { const a = c[i - 1], b = c[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return c[c.length - 1][1]; };

// topV: km/h a rpmTop en cada marcha. Masas con piloto, copiloto y combustible.
export const CARS = {
  yaris: {
    id: 'yaris', name: 'Toyota GR Yaris Rally1', year: '2025', drive: '4WD', L: 4.225, W: 1.875, Ht: 1.36, wb: 2.63, tf: 1.63, tr: 1.63, R: .325,
    mass: 1375, front: .53, cg: .43, I: [1480, 1560, 430], // cabeceo, guiñada, balanceo
    tq: [[1000, 180], [2000, 270], [3000, 405], [4000, 490], [5000, 500], [5500, 482], [6250, 433], [7000, 378], [7800, 318], [8300, 250]],
    idle: 1900, launch: 4200, redline: 7900, shiftUp: 7300, lag: .11, topV: [78, 108, 139, 172, 206], shiftT: .07,
    kf: 47000, kr: 43000, arbF: 15000, arbR: 17000, bump: 3900, reb: 6200, travel: .29, sag: .085,
    CdA: .92, ClF: .62, ClR: .92, brake: 5400, bal: .57, mu: 1.03, muR: 1.02, lsdF: [90, .28], lsdR: [120, .45], split: .5, steer: 34, engineBrake: 85, dmgRes: 1.15
  },
  i20n: {
    id: 'i20n', name: 'Hyundai i20 N Rally1', year: '2025', drive: '4WD', L: 4.10, W: 1.875, Ht: 1.37, wb: 2.63, tf: 1.63, tr: 1.62, R: .325,
    mass: 1375, front: .545, cg: .435, I: [1420, 1470, 430],
    tq: [[1000, 175], [2000, 280], [3000, 420], [4000, 488], [5000, 478], [5500, 460], [6250, 410], [7000, 358], [7800, 300], [8300, 235]],
    idle: 1900, launch: 4200, redline: 7900, shiftUp: 7150, lag: .13, topV: [76, 106, 137, 170, 203], shiftT: .07,
    kf: 46000, kr: 45000, arbF: 13500, arbR: 20500, bump: 4100, reb: 6300, travel: .28, sag: .085,
    CdA: .93, ClF: .64, ClR: .78, brake: 5400, bal: .55, mu: 1.03, muR: 1.02, lsdF: [80, .25], lsdR: [140, .55], split: .5, steer: 35, engineBrake: 85, dmgRes: 1.15
  },
  l037: {
    id: 'l037', name: 'Lancia Rally 037 Evo 2', year: '1984', drive: 'RWD', L: 3.915, W: 1.85, Ht: 1.245, wb: 2.44, tf: 1.51, tr: 1.49, R: .315,
    mass: 1150, front: .43, cg: .44, I: [1120, 1210, 360],
    tq: [[1000, 170], [2000, 235], [3000, 278], [4000, 308], [5000, 330], [5700, 334], [6500, 324], [7500, 302], [8000, 285], [8500, 255]],
    idle: 1300, launch: 5200, redline: 8400, shiftUp: 8100, lag: .035, topV: [72, 106, 139, 170, 200], shiftT: .21,
    kf: 32000, kr: 41000, arbF: 14000, arbR: 5000, bump: 3000, reb: 5000, travel: .24, sag: .085,
    CdA: .86, ClF: .16, ClR: .40, brake: 4300, bal: .55, mu: .97, muR: 1.09, lsdF: [0, 0], lsdR: [60, .25], split: 0, steer: 37, engineBrake: 70, dmgRes: .85
  },
  impreza: { // Grupo A de 1996: bóxer 2.0 turbo con brida de 34 mm, 300 CV y 480 Nm
    id: 'impreza', name: 'Subaru Impreza STI', year: '1996', drive: '4WD', L: 4.34, W: 1.77, Ht: 1.38, wb: 2.52, tf: 1.59, tr: 1.59, R: .318,
    mass: 1380, front: .55, cg: .42, I: [1540, 1590, 400],
    tq: [[1000, 130], [2000, 245], [2800, 390], [3500, 465], [4000, 480], [4800, 462], [5500, 383], [6200, 325], [7000, 262], [7700, 190]],
    idle: 1500, launch: 4300, redline: 7400, shiftUp: 6500, lag: .24, topV: [64, 92, 120, 148, 175, 206], shiftT: .13,
    kf: 41000, kr: 38000, arbF: 12500, arbR: 16500, bump: 3500, reb: 5600, travel: .25, sag: .085,
    CdA: .82, ClF: .22, ClR: .38, brake: 4900, bal: .57, mu: .97, muR: 1.02, lsdF: [70, .24], lsdR: [110, .45], split: .5, steer: 35, engineBrake: 75, dmgRes: 1
  },
  evo6: { // Grupo A de 1999: 4G63 turbo, 300 CV y 510 Nm
    id: 'evo6', name: 'Mitsubishi Lancer Evo VI', year: '1999', drive: '4WD', L: 4.35, W: 1.77, Ht: 1.40, wb: 2.51, tf: 1.62, tr: 1.62, R: .318,
    mass: 1380, front: .57, cg: .425, I: [1530, 1570, 405],
    tq: [[1000, 140], [2000, 285], [2700, 445], [3300, 510], [4200, 507], [5000, 445], [5600, 382], [6200, 328], [7000, 262], [7600, 192]],
    idle: 1500, launch: 4300, redline: 7300, shiftUp: 6300, lag: .18, topV: [62, 90, 118, 147, 174, 205], shiftT: .12,
    kf: 42000, kr: 38500, arbF: 11500, arbR: 18500, bump: 3500, reb: 5700, travel: .25, sag: .085,
    CdA: .84, ClF: .24, ClR: .46, brake: 4900, bal: .56, mu: .97, muR: 1.02, lsdF: [60, .22], lsdR: [130, .5], split: .5, steer: 36, engineBrake: 75, dmgRes: 1
  },
  p205: { // Pikes Peak 1987: 1905 cc turbo a 3 bar, unos 600 CV, 850 kg en vacío y alerones enormes que cargan el coche a partir de 100 km/h
    id: 'p205', name: 'Peugeot 205 T16 Pikes Peak', year: '1987', drive: '4WD', L: 3.825, W: 1.70, Ht: 1.35, big: [2.38, 1.73], camY: 1.80, wb: 2.54, tf: 1.50, tr: 1.50, R: .318,
    mass: 955, front: .45, cg: .42, I: [950, 1010, 295],
    tq: [[1000, 110], [2000, 175], [3000, 290], [3800, 430], [4600, 545], [5500, 590], [6500, 582], [7500, 550], [8000, 527], [8500, 430]],
    idle: 1400, launch: 5400, redline: 8300, shiftUp: 7900, lag: .30, topV: [74, 106, 139, 173, 210], shiftT: .14,
    kf: 36000, kr: 42000, arbF: 12000, arbR: 10000, bump: 3100, reb: 5100, travel: .25, sag: .085,
    CdA: 1.12, ClF: .80, ClR: 1.30, brake: 5000, bal: .55, mu: .99, muR: 1.06, lsdF: [55, .20], lsdR: [100, .40], split: .36, steer: 36, engineBrake: 70, dmgRes: .85
  },
  // --- raid. raid: conserva su suspensión larga también en asfalto; muA: agarre del taco en asfalto; vmax: limitador; td: escala de diferenciales
  // Dakar 2014 (Neil Woolridge): V8 5.0, 260 kW a 4500 rpm y 560 Nm a 4100, Sadev secuencial de 6 marchas; 250 mm de recorrido y 170 km/h
  ranger: {
    id: 'ranger', camD: 1.1, camY: 2.05, camL: .25, name: 'Ford Ranger Dakar', year: '2014', drive: '4WD', L: 4.93, W: 2.10, Ht: 1.99, wb: 3.096, tf: 1.80, tr: 1.80, R: .425, na: 1, raid: 1, clr: .33, bl: .95, bot: [.93, .84, .86], hop: 1,
    mass: 2230, front: .50, cg: .69, I: [3900, 4200, 1250],
    tq: [[800, 330], [1500, 420], [2500, 500], [3500, 545], [4100, 560], [4500, 552], [5000, 505], [5500, 440], [5800, 330]],
    idle: 850, launch: 3300, redline: 5650, shiftUp: 5350, lag: .03, topV: [58, 86, 113, 139, 163, 186], shiftT: .07, vmax: 172,
    kf: 43000, kr: 45000, arbF: 6500, arbR: 4500, bump: 5000, reb: 8200, travel: .32, sag: .115,
    CdA: 1.45, ClF: .08, ClR: .10, brake: 8600, bal: .60, mu: 1.0, muA: .80, muR: 1.09, lsdF: [90, .25], lsdR: [150, .42], split: .5, steer: 34, engineBrake: 120, dmgRes: 1.9, kc: 1.25, Iw: 2.6, Ie: .17, hbk: 1.8, td: 1.6
  },
  // Dakar 2021: Gyrtech 12.5 turbodiésel de 960 CV, automática Allison, ejes rígidos con ballestas; 9,6 t con tripulación y límite de 140 km/h
  maz: {
    id: 'maz', camD: 5.0, camY: 3.75, camL: .85, name: 'MAZ-6440RR Dakar', year: '2021', drive: '4WD', L: 7.24, W: 2.55, Ht: 3.40, wb: 4.2985, tf: 2.12, tr: 2.12, R: .645, raid: 1, ax: 1, clr: .45, bl: 1.55, bot: [.86, .76, .78], hop: .85,
    mass: 9600, front: .52, cg: 1.18, I: [40000, 43000, 11500],
    tq: [[500, 1500], [800, 2700], [1000, 3700], [1200, 4300], [1500, 4400], [1800, 3700], [2000, 3370], [2200, 2900], [2400, 1900]],
    idle: 620, launch: 1500, redline: 2350, shiftUp: 2080, lag: .30, bst: [650, 650], topV: [30, 50, 71, 97, 128, 172], shiftT: .16, vmax: 140,
    kf: 172000, kr: 160000, arbF: 30000, arbR: 16000, bump: 17000, reb: 29000, travel: .34, sag: .125,
    CdA: 5.6, ClF: 0, ClR: 0, brake: 60000, bal: .58, mu: .75, muA: .55, muR: 1.12, lsdF: [500, .30], lsdR: [700, .42], split: .5, steer: 36, engineBrake: 3600, dmgRes: 4.5, kc: 8, cap: 9000, Iw: 34, Ie: 3.4, hbk: 13, td: 8, dk: 9, slip: 850
  },
  // Rallye Design Package: bóxer 3.0 biturbo de 480 CV y 570 Nm, PDK de 8, 1605 kg, 50 mm más alto que un Carrera y 240 km/h por los neumáticos mixtos
  p911: {
    id: 'p911', camY: 1.62, big: [2.45, 1.75], name: 'Porsche 911 Dakar', year: '2023', drive: '4WD', L: 4.53, W: 2.03, Ht: 1.34, wb: 2.454, tf: 1.60, tr: 1.58, R: .3730, Rf: .3517, road: 1, mid: 1, clr: .161, ts: .32, cl: .40, bot: [.80, .93, .93], hop: .60,
    mass: 1690, front: .40, cg: .52, I: [2150, 2250, 640],
    tq: [[1000, 300], [1700, 430], [2300, 570], [5000, 570], [5800, 556], [6500, 518], [7000, 470], [7600, 380]],
    idle: 900, launch: 4600, redline: 7500, shiftUp: 7000, lag: .13, bst: [900, 900], topV: [61, 95, 140, 190, 238, 300], shiftT: .045, vmax: 240,
    kf: 42000, kr: 61000, arbF: 15500, arbR: 12500, bump: 3300, reb: 5700, travel: .21, sag: .080,
    CdA: .86, ClF: .04, ClR: .12, brake: 8200, bal: .60, mu: .88, muG: .92, muR: 1.10, lsdF: [40, .12], lsdR: [140, .40], split: .5, steer: 35, engineBrake: 70, dmgRes: 1.0, kc: 1.3, hbk: 1.2
  },
  // Serie 250: diésel 2.8 de 204 CV y 500 Nm, automática de 8, chasis de largueros, eje trasero rígido y unos 2,35 t en vacío
  lc250: {
    id: 'lc250', camD: .7, camY: 1.85, camL: .2, name: 'Toyota Land Cruiser 250', year: '2025', drive: '4WD', L: 4.925, W: 1.98, Ht: 1.92, wb: 2.853, tf: 1.665, tr: 1.665, R: .403, road: 1, ax: 2, clr: .221, bl: .85, bot: [.78, .84, .85], hop: .55,
    mass: 2490, front: .53, cg: .73, I: [4100, 4300, 1250],
    tq: [[700, 250], [1200, 400], [1600, 450], [2800, 450], [3000, 432], [3400, 384], [3800, 318], [4200, 230], [4500, 90]],
    idle: 720, launch: 1900, redline: 4300, shiftUp: 3850, lag: .22, bst: [700, 900], topV: [36, 59, 91, 117, 148, 178, 215, 260], shiftT: .2, vmax: 170,
    kf: 46000, kr: 44000, arbF: 15000, arbR: 9000, bump: 3700, reb: 5600, travel: .27, sag: .105,
    CdA: 1.15, ClF: 0, ClR: 0, brake: 9800, bal: .62, mu: .62, muG: .80, muR: 1.05, lsdF: [20, .04], lsdR: [40, .12], split: .5, steer: 37, engineBrake: 130, dmgRes: 1.5, kc: 1.25, Iw: 2.6, Ie: .26, hbk: 1.7, td: 1.6
  },
  // De calle: V12 6.5 atmosférico, 770 CV a 8500 rpm y 720 Nm a 6750; 1525 kg en seco, 43/57, ALA 2.0 y neumático semislick
  svj: {
    id: 'svj', name: 'Lamborghini Aventador SVJ', year: '2019', drive: '4WD', L: 4.943, W: 2.098, Ht: 1.136, wb: 2.70, tf: 1.74, tr: 1.66, R: .3575, Rf: .3335, road: 1, mid: 1, na: 1, clr: .115, ts: .36, cl: .30, bot: [.73, .92, 1.0], hop: .40,
    mass: 1715, front: .43, cg: .44, I: [2150, 2320, 640],
    tq: [[1000, 420], [2000, 520], [3000, 590], [4500, 650], [6000, 705], [6750, 720], [7500, 695], [8500, 636], [8800, 600]],
    idle: 950, launch: 4300, redline: 8700, shiftUp: 8480, lag: .03, topV: [80, 125, 168, 209, 257, 314, 352], shiftT: .06,
    kf: 76000, kr: 101000, arbF: 34000, arbR: 25000, bump: 3900, reb: 7600, travel: .125, sag: .047,
    CdA: .80, ClF: .30, ClR: .52, brake: 10200, bal: .64, mu: 1.05, muG: .74, muR: 1.05, lsdF: [40, .15], lsdR: [120, .35], split: .5, steer: 33, engineBrake: 95, dmgRes: .8, kc: 1.7, hbk: 1.3
  },
  // LMP1 sin reglamento del récord (5:19,546): V4 2.0 turbo de 720 CV atrás, motor eléctrico de 440 CV delante, 849 kg y alerones activos.
  // CdA/Cl: alerones cerrados; aero: abiertos en recta. hyb: potencia y energía útil de la batería, que se recarga frenando y con la turbina del escape
  p919: {
    id: 'p919', name: 'Porsche 919 Hybrid Evo', year: '2018', drive: 'Híbrido', L: 5.078, W: 1.90, Ht: 1.05, wb: 2.905, tf: 1.60, tr: 1.60, R: .355, Rf: .355, road: 1, mid: 1, clr: .078, bot: [.76, .93, 1.14], hop: .40, lref: 2.4,
    mass: 935, front: .48, cg: .30, I: [1010, 1120, 260],
    tq: [[1500, 170], [3000, 330], [4500, 520], [6000, 640], [7000, 650], [8000, 622], [8800, 575], [9100, 545], [9400, 470]],
    idle: 1900, launch: 5600, redline: 9050, shiftUp: 8900, lag: .10, topV: [112, 150, 192, 236, 282, 324, 366], shiftT: .03, Ie: .085,
    kf: 215000, kr: 235000, arbF: 60000, arbR: 38000, bump: 5600, reb: 9000, travel: .080, sag: .011,
    CdA: 1.18, ClF: 2.35, ClR: 2.75, aero: { CdA: .78, ClF: 1.35, ClR: 1.45 }, hyb: { P: 323600, E: 4.6e6, T: 1500 }, brake: 17500, bal: .55, mu: 1.28, muG: .66, muR: 1.05, lsdF: [20, .1], lsdR: [120, .35], split: .5, steer: 27, engineBrake: 60, dmgRes: .7, kc: 1.5, hbk: 1.2
  },
  // One:1: V8 5.0 biturbo de 1360 CV a 7500 rpm y 1371 Nm a 6000 para 1360 kg; desarrollos reales (3,13 a 0,69 con grupo 3,45): 440 km/h a 8250 rpm.
  // Carga de 610 kg a 260 km/h y 830 kg a 440: el alerón y las aletas se aplanan en recta
  one1: {
    id: 'one1', name: 'Koenigsegg One:1', year: '2014', drive: 'RWD', L: 4.50, W: 2.06, Ht: 1.15, wb: 2.662, tf: 1.742, tr: 1.716, R: .3371, Rf: .3095, road: 1, mid: 1, clr: .100, bot: [.68, .88, .93], hop: .40, tcs: 1,
    mass: 1435, front: .44, cg: .42, I: [1800, 1950, 520],
    tq: [[1000, 420], [2000, 760], [2700, 960], [3000, 1020], [4500, 1220], [6000, 1371], [7500, 1273], [8000, 1165], [8250, 1090], [8500, 800]],
    idle: 950, launch: 3900, redline: 8250, shiftUp: 8060, lag: .20, eff: .80, bst: [1500, 2000], topV: [93.5, 139.4, 192.6, 250, 311, 375, 424], shiftT: .09, cap: 2000,
    kf: 78000, kr: 99000, arbF: 36000, arbR: 25000, bump: 3700, reb: 7000, travel: .120, sag: .040,
    CdA: .92, ClF: .85, ClR: 1.06, aero: { CdA: .545, ClF: .42, ClR: .56 }, brake: 10600, bal: .62, mu: 1.09, muG: .76, muR: 1.14, muRt: 1.36, lsdF: [0, 0], lsdR: [130, .38], split: 0, steer: 33, engineBrake: 90, dmgRes: .75, kc: 1.9, hbk: 1.2
  },
  // SuperVan 4.2, eléctrica: un motor delante y dos detrás, 1050 kW, sin cambio de marchas, batería de 50 kWh, 600 kW de recuperación y unos 2000 kg de carga a 240 km/h.
  // ev: potencia y par máximo en rueda de cada eje, energía útil (J), recuperación máxima (W) y retención al soltar (g)
  svan: {
    id: 'svan', camD: .5, camY: 1.95, big: [2.7, 1.95], name: 'Ford SuperVan 4.2', year: '2023', drive: 'Eléctrico', L: 5.20, W: 2.22, Ht: 1.80, wb: 3.119, tf: 1.904, tr: 1.904, R: .352, Rf: .352, road: 1, mid: 1, na: 1, clr: .085, bot: [.72, .92, .92], hop: .40, lref: 2.2,
    mass: 1800, front: .46, cg: .42, I: [2700, 2950, 800],
    tq: [[0, 0], [16000, 0]], ev: { F: 350000, R: 700000, Tf: 3900, Tr: 7700, E: 1.62e8, reg: 600000, lift: .22 },
    idle: 0, launch: 0, redline: 16000, shiftUp: 1e9, lag: .03, topV: [300], shiftT: 0,
    kf: 235000, kr: 262000, arbF: 80000, arbR: 60000, bump: 8200, reb: 14000, travel: .085, sag: .0170,
    CdA: 2.25, ClF: 3.25, ClR: 4.0, brake: 20500, bal: .56, mu: 1.09, muG: .68, muR: 1.05, lsdF: [20, .1], lsdR: [0, 0], split: .5, steer: 29, engineBrake: 0, dmgRes: .8, kc: 1.5, hbk: 1.4
  },
  // V10 5.2 atmosférico, 610 CV a 8000 rpm y 560 Nm a 6500; 1470 kg en seco, 44 mm más alto que un Huracán y neumático mixto
  sterr: {
    id: 'sterr', name: 'Lamborghini Huracán Sterrato', year: '2023', drive: '4WD', L: 4.525, W: 1.956, Ht: 1.248, wb: 2.634, tf: 1.68, tr: 1.64, R: .3567, Rf: .337, road: 1, mid: 1, na: 1, clr: .171, ts: .40, cl: .45, bot: [.82, .95, .95], hop: .55,
    mass: 1660, front: .43, cg: .47, I: [1950, 2080, 600],
    tq: [[1000, 330], [2000, 400], [3000, 455], [4500, 505], [6500, 560], [7300, 552], [8000, 536], [8600, 480]],
    idle: 1000, launch: 4200, redline: 8500, shiftUp: 8250, lag: .03, topV: [72, 108, 145, 183, 219, 249, 268], shiftT: .045,
    kf: 52000, kr: 68000, arbF: 21000, arbR: 17000, bump: 3500, reb: 6200, travel: .19, sag: .068,
    CdA: .84, ClF: .05, ClR: .14, brake: 8200, bal: .64, mu: .88, muG: .90, muR: 1.04, lsdF: [40, .15], lsdR: [130, .40], split: .5, steer: 34, engineBrake: 85, dmgRes: .95, kc: 1.3, hbk: 1.15
  },
  // Kart con motor de 125 cc y 2 tiempos: unos 30 CV a 11 750 rpm, corte a 16 000, una sola marcha, sin suspensión, eje trasero rígido y freno solo detrás
  kart: {
    id: 'kart', name: 'Go Kart 125 2T', year: '2 tiempos', drive: 'RWD', L: 1.72, W: 1.27, Ht: 1.02, wb: 1.044, tf: .984, tr: 1.08, R: .1566, Rf: .1203, road: 1, mid: 1, na: 1, clr: .055, kart: 1, bot: [.86, .88, .95], hop: .4, slip: 6800,
    mass: 165, front: .42, cg: .27, I: [21, 24, 11],
    tq: [[2000, 7], [4000, 11], [6000, 14.5], [8000, 18], [9500, 19.8], [10800, 19.2], [11750, 17.9], [13500, 14.2], [15000, 10.6], [16000, 7]],
    idle: 2300, launch: 7600, redline: 15700, shiftUp: 15600, lag: .02, topV: [158], shiftT: .05,
    kf: 46000, kr: 58000, arbF: 9000, arbR: 3000, bump: 950, reb: 1300, travel: .045, sag: .0072,
    CdA: .36, ClF: 0, ClR: 0, brake: 330, bal: 0, mu: 1.28, muG: .80, muR: 1.04, lsdF: [0, 0], lsdR: [70, .6], split: 0, steer: 26, engineBrake: 3.2, dmgRes: .75, kc: .035, Ie: .0030, Iw: .06, dk: .06, hbk: .1
  }
};

// En asfalto los coches de carreras van más bajos y duros
// (los de calle ya vienen así; en grava se levantan y ablandan)
export function tune(c, tar, ka) { if (ka && c.kart) return { ...c, ...KK };  if (c.raid) return !tar ? c : { ...c, mu: c.muA, kf: c.kf * 1.12, kr: c.kr * 1.12, arbF: c.arbF * 1.25, arbR: c.arbR * 1.25, sag: c.sag * .93, cg: c.cg - .015 }; if (c.hyb && !tar) return { ...c, mu: c.muG, kf: 92000, kr: 104000, arbF: 26000, arbR: 15000, travel: .17, sag: .026, cg: c.cg + .06, clr: .150, bump: 4000, reb: 6200, ClF: c.ClF * .45, ClR: c.ClR * .45, aero: { CdA: 1.0, ClF: .7, ClR: .8 } }; if (c.ev && !tar) return { ...c, mu: c.muG, kf: 104000, kr: 118000, arbF: 30000, arbR: 19000, travel: .20, sag: .037, cg: c.cg + .06, clr: .165, bump: 5600, reb: 8600, CdA: 1.7, ClF: c.ClF * .45, ClR: c.ClR * .45, ev: { ...c.ev, lift: .10, Tf: 4600, Tr: 5600, F: 480000, R: 570000 }, tv: 0 }; if (c.road) return tar ? c : c.kart ? { ...c, mu: c.muG, kf: 17000, kr: 23000, arbF: 2500, arbR: 800, bump: 620, reb: 900, travel: .10, sag: .0185, cg: c.cg + .02, clr: .08, topV: [120] } : { ...c, mu: c.muG, kf: c.kf * .72, kr: c.kr * .72, arbF: c.arbF * .6, arbR: c.arbR * .6, travel: c.travel + .06, sag: c.sag * 1.39, cg: c.cg + .035, muR: c.muRt || c.muR, clr: c.clr + .045, bump: c.bump * .9, reb: c.reb * .85 }; return !tar ? c : { ...c, kf: c.kf * 1.75, kr: c.kr * 1.75, arbF: c.arbF * 1.6, arbR: c.arbR * 1.45, bump: c.bump * 1.25, reb: c.reb * 1.3, travel: c.travel * .78, sag: c.sag * .82, cg: c.cg - .045, shiftUp: c.shiftUp }; }
// puesta a punto del kart para circuito de karting: desarrollo corto, neumático blando, freno también delante
export const KK = { topV: [100], mu: 1.42, lsdR: [10, .3], muR: 1.06, bal: .3, brake: 400, steer: 29, clr: .048, kb: 14 };
export const KA = { mu: .90, br: .55, yr: .18 };
const h_ = (k, c) => k ? 1 - c.front : c.front, J_ = c => c.I[1], BST = [1500, 1800];
export class Car {
  constructor(spec, track, world) {
    spec = tune(spec, track.es, track.ka); this.c = spec; this.t = track; this.world = world; const c = spec;
    this.pos = [0, 0, 0]; this.q = [0, 0, 0, 1]; this.v = [0, 0, 0]; this.w = [0, 0, 0]; // w en ejes locales
    this.R = new Float64Array(9); this.hint = -1;
    const a = c.wb * (1 - c.front), b = c.wb * c.front, W = c.mass * G;
    this.restF = W * c.front / 2; this.restR = W * (1 - c.front) / 2; this.ax = [a, b];
    this.wh = [0, 1, 2, 3].map(i => {
      const fr = i < 2, x = (i % 2 ? 1 : -1) * (fr ? c.tf : c.tr) / 2, z = fr ? -a : b, k = fr ? c.kf : c.kr, load = fr ? this.restF : this.restR;
      const preload = load - k * c.sag; // fuerza a c=0 para que el reposo quede en c.sag
      return { fr, x, z, k, pre: Math.max(0, preload), R: fr && c.Rf || c.R, comp: c.sag, cv: 0, om: 0, ang: 0, st: 0, Fz: 0, sx: 0, sy: 0, slip: 0, on: false, surf: {}, load, flat: 0, bent: 0, hit: 0, fx: 0, fy: 0 };
    });
    // y: altura (respecto al CdG) del centro de rueda con suspensión totalmente extendida = -(cg - R) - (−sag)
    for (const w of this.wh) w.yExt = w.R - c.cg - c.sag;
    const hw = c.W / 2, f = a + (c.L - c.wb) * .46, r = b + (c.L - c.wb) * .54, lo = -c.cg + (c.clr || .2), bl = -c.cg + (c.bl || (c.kart ? .22 : c.road ? .55 : .72)), top = c.Ht - c.cg, tz = c.kart ? [.05, .35] : [-.35, .75];
    this.front = -f; this.rear = r; this.hw = hw;
    this.pts = [[-hw * .85, lo + .05, -f], [hw * .85, lo + .05, -f], [-hw * .85, lo + .1, r], [hw * .85, lo + .1, r], [-hw * .92, lo, 0], [hw * .92, lo, 0], [0, lo, -f * .8], [0, lo, r * .7],
      [-hw, bl, -f * .85], [hw, bl, -f * .85], [-hw, bl, r * .95], [hw, bl, r * .95], [-hw * (c.kart ? .3 : .62), top, tz[0]], [hw * (c.kart ? .3 : .62), top, tz[0]], [-hw * (c.kart ? .3 : .62), top, tz[1]], [hw * (c.kart ? .3 : .62), top, tz[1]], [-hw, bl, 0], [hw, bl, 0]];
    this.ratio = c.topV.map(v => (c.redline - 300) * Math.PI / 30 / (v / 3.6 / c.R)); this.revR = this.ratio[0] * 1.05;
    this.rpmW = c.idle * Math.PI / 30; this.gear = 1; this.shift = 0; this.boost = 0; this.thr = 0; this.clutch = 1;
    this.in = { thr: 0, brk: 0, steer: 0, hb: 0 }; this.auto = true; this.assist = { abs: true, tc: false, stab: .25 };
    this.dmg = { engine: 0, steer: 0, body: 0, aero: 0, imp: [] }; this.ev = []; this.air = 0; this.airD = 0; this.lastJump = null; this.gforce = [0, 0, 0]; this.maxImpact = 0;
    this.fwd = 0; this.speed = 0; this.rpm = 0; this.steer = 0; this.time = 0; this.dt = 1 / 480; this.acc = 0; this.wet = 0; this.stall = false; this.damageOn = true; this.pv = [0, 0, 0]; this.soc = 1; this.eP = 0; this.drs = 0;
  }
  mat() { const [x, y, z, w] = this.q, R = this.R; R[0] = 1 - 2 * (y * y + z * z); R[1] = 2 * (x * y - z * w); R[2] = 2 * (x * z + y * w); R[3] = 2 * (x * y + z * w); R[4] = 1 - 2 * (x * x + z * z); R[5] = 2 * (y * z - x * w); R[6] = 2 * (x * z - y * w); R[7] = 2 * (y * z + x * w); R[8] = 1 - 2 * (x * x + y * y); }
  place(s, d = 0, speed = 0) {
    const p = this.t.pose(s, d), a = this.t.pose(s + 1.3, d), b = this.t.pose(s - 1.3, d), l = this.t.pose(s, d - .8), r = this.t.pose(s, d + .8);
    let f = [a.x - b.x, a.y - b.y, a.z - b.z], n = Math.hypot(...f); f = f.map(v => v / n); let rt = [r.x - l.x, r.y - l.y, r.z - l.z];
    const dot = rt[0] * f[0] + rt[1] * f[1] + rt[2] * f[2]; rt = rt.map((v, i) => v - f[i] * dot); n = Math.hypot(...rt); rt = rt.map(v => v / n);
    const u = [rt[1] * f[2] - rt[2] * f[1], rt[2] * f[0] - rt[0] * f[2], rt[0] * f[1] - rt[1] * f[0]];
    // columnas: x=rt, y=u, z=-f
    const m = [rt[0], u[0], -f[0], rt[1], u[1], -f[1], rt[2], u[2], -f[2]], tr = m[0] + m[4] + m[8]; let q;
    if (tr > 0) { const S = Math.sqrt(tr + 1) * 2; q = [(m[7] - m[5]) / S, (m[2] - m[6]) / S, (m[3] - m[1]) / S, S / 4]; }
    else if (m[0] > m[4] && m[0] > m[8]) { const S = Math.sqrt(1 + m[0] - m[4] - m[8]) * 2; q = [S / 4, (m[1] + m[3]) / S, (m[2] + m[6]) / S, (m[7] - m[5]) / S]; }
    else if (m[4] > m[8]) { const S = Math.sqrt(1 + m[4] - m[0] - m[8]) * 2; q = [(m[1] + m[3]) / S, S / 4, (m[5] + m[7]) / S, (m[2] - m[6]) / S]; }
    else { const S = Math.sqrt(1 + m[8] - m[0] - m[4]) * 2; q = [(m[2] + m[6]) / S, (m[5] + m[7]) / S, S / 4, (m[3] - m[1]) / S]; }
    this.q = q; this.pos = [p.x + u[0] * this.c.cg, p.y + u[1] * this.c.cg, p.z + u[2] * this.c.cg]; this.v = f.map(x => x * speed); this.w = [0, 0, 0]; this.hint = p.i; this.mat();
    for (const w of this.wh) { w.om = speed / w.R; w.comp = this.c.sag; w.st = 0; w.hint = p.i; }
    this.gear = 1; if (speed > 1) while (this.gear < this.c.topV.length && speed * 3.6 > this.c.topV[this.gear - 1] * .85) this.gear++;
    this.rpmW = Math.max(this.c.idle * Math.PI / 30, speed / this.c.R * this.ratio[this.gear - 1]); this.steer = 0; this.air = 0; this.acc = 0; this.s = s; this.d = d; this.soc = this.c.ev ? .98 : 1; this.eP = 0; this.drs = 0;
  }
  step(dt) { dt = Math.min(dt, .1); if (dt <= 0) return; const n = Math.max(1, Math.ceil(dt / this.dt - 1e-6)), h = dt / n; for (let i = 0; i < n; i++) this.sub(h); } // pasos exactos por imagen: sin resto no hay tirones a alta velocidad
  toW(l) { const R = this.R; return [R[0] * l[0] + R[1] * l[1] + R[2] * l[2], R[3] * l[0] + R[4] * l[1] + R[5] * l[2], R[6] * l[0] + R[7] * l[1] + R[8] * l[2]]; }
  sub(dt) {
    const c = this.c, R = this.R, v = this.v, p = this.pos, w = this.w, t = this.t, Ie = c.Ie || .13, Iw = c.Iw || 1.25, kc = c.kc || 1, dk = c.dk || 1, td = c.td || 1, ms = Math.max(1, c.mass / 1800); this.time += dt; this.mat();
    let Fx = 0, Fy = -c.mass * G, Fz = 0, Tx = 0, Ty = 0, Tz = 0; // F global, T local
    const add = (fx, fy, fz, lx, ly, lz) => { Fx += fx; Fy += fy; Fz += fz; const a = R[0] * fx + R[3] * fy + R[6] * fz, b = R[1] * fx + R[4] * fy + R[7] * fz, e = R[2] * fx + R[5] * fy + R[8] * fz; Tx += ly * e - lz * b; Ty += lz * a - lx * e; Tz += lx * b - ly * a; };
    const vl = [R[0] * v[0] + R[3] * v[1] + R[6] * v[2], R[1] * v[0] + R[4] * v[1] + R[7] * v[2], R[2] * v[0] + R[5] * v[1] + R[8] * v[2]], fwd = -vl[2], sp = Math.hypot(v[0], v[1], v[2]);
    this.fwd = fwd; this.speed = sp; const I = this.in;
    // --- dirección: la caída del avance (caster) alinea las ruedas con la velocidad
    const beta = fwd > 4 ? Math.atan2(vl[0], fwd) : 0, mx = c.steer * Math.PI / 180, lim = I.kb ? Math.min(mx, c.wb * (c.hyb || c.ev || c.tcs ? 11 * c.mu + .0045 * (c.ClF + c.ClR) / 5.1 * (c.hyb ? 1 : 935 / c.mass) * sp * sp : c.kb || 11) / Math.max(9, sp * sp) + (c.split ? .17 : .15) - .075 * clamp((sp - 30) / 35, 0, 1)) : mx * clamp(1.12 - sp / 62, .42, 1);
    let tgt = I.steer * lim + clamp(beta, -.55, .55) * (this.assist.stab + (I.raw ? 0 : .42)) - clamp(w[1] * -.0, -.1, .1) + this.dmg.steer;
    tgt = clamp(tgt, -mx, mx); const rate = (I.raw ? 9 : 5.2) * dt; this.steer += clamp(tgt - this.steer, -rate, rate);
    // --- motor y caja
    this.thr += clamp(I.thr - this.thr, -dt * 14, dt * 11); if (this.shift > 0) this.shift -= dt;
    this.shiftCd = Math.max(0, (this.shiftCd || 0) - dt);
    const hyb = c.hyb, ev = c.ev, awd = c.split > 0 && c.split < 1 && !hyb && !ev, fwdD = c.split === 1, drv = awd || hyb || ev ? [0, 1, 2, 3] : fwdD ? [0, 1] : [2, 3], rear = this.wh[2].om * .5 + this.wh[3].om * .5, frontO = this.wh[0].om * .5 + this.wh[1].om * .5;
    const wd = awd && I.hb < .3 ? (rear + frontO) / 2 : ev ? (rear + frontO) / 2 : c.split > 0 && !hyb ? frontO : rear, rt = this.gear > 0 ? this.ratio[this.gear - 1] : this.gear < 0 ? -this.revR : 0;
    const rpm = this.rpmW * 30 / Math.PI; this.rpm = rpm;
    const bs = c.bst || BST, bt = clamp((rpm - bs[0]) / bs[1], .25, 1) * (.25 + .75 * this.thr); this.boost += (bt - this.boost) * Math.min(1, dt / c.lag * (bt > this.boost ? 1 : .5));
    const cut = this.shift > 0 || rpm > c.redline + 150, eH = 1 - this.dmg.engine * .75;
    let Te = curve(c.tq, rpm) * this.thr * (c.na ? 1 : .3 + .7 * Math.min(1, this.boost / (.25 + .75 * this.thr))) * eH; if (cut) Te = 0; if (this.dead) Te = 0; if (c.vmax && fwd * 3.6 > c.vmax - 3) Te *= clamp((c.vmax - fwd * 3.6) / 3, 0, 1);
    if (this.assist.tc && fwd > 1) { let s = 0; for (const i of drv) s = Math.max(s, this.wh[i].sx); Te *= clamp(1.5 - s * 2.2, .25, 1); }
    if (hyb || c.tcs && this.assist.tc) Te *= clamp((.21 - Math.max(this.wh[2].sx, this.wh[3].sx)) / .09, .06, 1); // control de tracción de competición
    Te -= (1 - this.thr) * c.engineBrake * clamp(rpm / 6000, .1, 1.2); if (rpm < c.idle) Te += (c.idle - rpm) * .6 * Ie / .13;
    const sync = wd * rt, slipLow = Math.abs(sync) < (c.slip || c.idle * 1.35) * Math.PI / 30 || this.gear === 0;
    // embrague: deslizante en salida
    let cap = this.shift > 0 ? 0 : slipLow ? (I.thr > .05 ? (clamp((rpm - lerp(c.idle * .9, c.launch, this.thr)) * .55, 0, 650) + 25 * this.thr) * kc : 0) : c.cap || 1100 * (c.kart ? .06 : 1); if (this.gear === 0) cap = 0; if (I.hb > .3 && (hyb || c.split === 0)) cap = 0;
    const Tc = clamp((this.rpmW - sync) * 38 * Ie / .13, -cap, cap); this.rpmW += (Te - Tc) / Ie * dt; this.rpmW = clamp(this.rpmW, 60, (c.redline + 450) * Math.PI / 30);
    if (ev) this.rpmW = Math.min(Math.abs(wd) * this.ratio[0], (c.redline + 450) * Math.PI / 30); const Tw = ev ? 0 : Tc * rt * (c.eff || .93); this.load = Tc;
    if (this.auto) this.autoGear(rpm, fwd, sync); 
    const Td = [0, 0, 0, 0], W4 = this.wh;
    const lock = (a, b, pre, ramp, T, k) => clamp((W4[a].om - W4[b].om) * k * td, -(pre + ramp * Math.abs(T)), pre + ramp * Math.abs(T));
    if (awd) {
      const hb = I.hb > .3, ts = c.ts || .5, cl = c.cl || 1, tf = hb ? Tw : Tw * ts, tr = hb ? 0 : Tw * (1 - ts); const cc = hb ? 0 : clamp((frontO * (c.Rf ? c.Rf / c.R : 1) - rear) * 260 * cl * td, -2600 * cl * td, 2600 * cl * td);
      const A = tf - cc, B = tr + cc, lf = lock(0, 1, c.lsdF[0], c.lsdF[1], A, 110), lr = lock(2, 3, c.lsdR[0], c.lsdR[1], B, 110);
      Td[0] = A / 2 - lf; Td[1] = A / 2 + lf; Td[2] = B / 2 - lr; Td[3] = B / 2 + lr;
    } else if (fwdD) { const lf = lock(0, 1, c.lsdF[0], c.lsdF[1], Tw, 110); Td[0] = Tw / 2 - lf; Td[1] = Tw / 2 + lf; } else { const lr = lock(2, 3, c.lsdR[0], c.lsdR[1], Tw, 110); Td[2] = Tw / 2 - lr; Td[3] = Tw / 2 + lr; }
    let bat = 0; if (hyb) { // motor eléctrico delantero: empuja con gas y carga la batería al frenar; además la turbina del escape genera
      const eO = Math.max(0, frontO), th = this.gear > 0 && !this.dead && I.hb < .3 ? this.thr : 0, cr = rpm > 3000 ? 62000 * this.thr * rpm / 9000 : 0, Pw = th * (Math.min(1, this.soc / .18) * (hyb.P - cr) + cr) * eH; let Te_ = 0;
      if (th > .02) { Te_ = Math.min(hyb.T, Pw / Math.max(eO, 20)) * th; for (const k of [0, 1]) Td[k] += Te_ / 2 * clamp((.19 - W4[k].sx) / .08, 0, 1); }
      const out = Te_ * eO; let inn = 0; if (I.brk > .02 && fwd > 8) inn = Math.min(420000, I.brk * c.brake * c.bal * eO * .8, (Math.abs(W4[0].fx) + Math.abs(W4[1].fx)) * fwd); bat = cr + inn * .85 - out / .95; this.soc = clamp(this.soc + bat * dt / hyb.E, 0, 1); this.eP += ((out - inn) / hyb.P - this.eP) * Math.min(1, dt * 25);
    }
    if (ev) { // eléctrico: par inmediato en cada eje, dos motores traseros que reparten entre las ruedas, retención al soltar y recuperación al frenar
      const dir = this.gear < 0 ? -1 : this.gear ? 1 : 0, th = this.dead ? 0 : this.thr, low = this.soc > .05 ? 1 : .4 + 12 * this.soc, lim = this.assist.tc ? t.es ? .19 : .24 : t.es ? .42 : .60; let out = 0, inn = 0;
      for (const k of [0, 2]) { const o = (W4[k].om + W4[k + 1].om) / 2, w_ = Math.abs(o), Tm = k ? ev.Tr : ev.Tf, P = (k ? ev.R : ev.F) * eH * low, hb = I.hb > .3 && k ? 0 : 1; let T_ = th * hb * dir * Math.min(Tm * (dir < 0 ? .35 : 1), P / Math.max(w_, 10)) * clamp((c.redline * Math.PI / 30 / this.ratio[0] - w_) / 2, 0, 1); if (dir < 0) T_ *= clamp((12 + fwd) / 3, 0, 1);
        const tv = k && c.tv !== 0 ? clamp(this.steer * 2.2, -.22, .22) * th : 0; for (const j of [k, k + 1]) { const f = clamp((lim - W4[j].sx) / (lim * .42), 0, 1) * (1 + (j & 1 ? -tv : tv)); Td[j] += T_ / 2 * f; out += T_ / 2 * f * W4[j].om; }
        if (!k) { const l = lock(0, 1, c.lsdF[0], c.lsdF[1], T_, 110); Td[0] -= l; Td[1] += l; }
        if (dir > 0 && fwd > 1) { const l = (1 - th) * hb * ev.lift * c.mass * G * h_(k, c) * c.R * clamp((fwd - 1) / 5, 0, 1) * (this.soc < .99 ? 1 : .35); for (const j of [k, k + 1]) { const q = l / 2 * clamp((.10 - (W4[j].sx || 0)) / .05, 0, 1); Td[j] -= q; inn += q * W4[j].om; } } }
      if (I.brk > .02 && fwd > 4) inn += Math.min(ev.reg - Math.min(inn, ev.reg), I.brk * c.brake / c.R * fwd * .75, (Math.abs(W4[0].fx) + Math.abs(W4[1].fx) + Math.abs(W4[2].fx) + Math.abs(W4[3].fx)) * fwd * .75);
      this.soc = clamp(this.soc + (inn * .88 - out / .93) * dt / ev.E, 0, 1); this.eP += ((out > inn ? out / (ev.F + ev.R) : -inn / ev.reg) - this.eP) * Math.min(1, dt * 30);
    }
    // --- ruedas
    let on = 0, roll = 0, hits = 0; const st = Math.sin(this.steer), ct = Math.cos(this.steer);
    const comp = [W4[0].comp, W4[1].comp, W4[2].comp, W4[3].comp];
    for (let i = 0; i < 4; i++) {
      const h = W4[i], Rw = h.R * (1 - .13 * h.flat), S = h.surf;
      const top = h.yExt + c.travel; // posición del centro con compresión máxima
      const mx_ = p[0] + R[0] * h.x + R[1] * top + R[2] * h.z, my = p[1] + R[3] * h.x + R[4] * top + R[5] * h.z, mz = p[2] + R[6] * h.x + R[7] * top + R[8] * h.z;
      const ux = R[1], uy = R[4], uz = R[7];
      const gx = mx_ - ux * (c.travel - h.comp), gz = mz - uz * (c.travel - h.comp); t.sample(gx, gz, h.hint === undefined ? this.hint : h.hint, S); h.hint = S.i;
      const un = ux * S.nx + uy * S.ny + uz * S.nz, dist = (mx_ - gx) * S.nx + (my - S.h) * S.ny + (mz - gz) * S.nz;
      let cp = -1; if (un > .25) cp = c.travel - (dist - Rw) / un; // >0 en contacto
      const old = h.comp; let F = 0; h.on = cp > 0;
      if (cp > 0) {
        const over = cp - c.travel; const cc = Math.min(cp, c.travel + .06); let cv = clamp((cc - old) / dt, -10, 10); h.cv += (cv - h.cv) * .35; cv = h.cv; h.comp = cc;
        F = h.pre + h.k * Math.min(cc, c.travel); const u = cc - c.travel * .68; if (u > 0) F += h.k * 5.5 * u * u / (c.travel * .32) * 2.2; // tope hidráulico progresivo
        if (over > 0) F += over * (c.kart ? 130000 : 420000 * ms);
        F += cv > 0 ? (cv < .35 ? cv * c.bump * 1.25 : .35 * c.bump * 1.25 + (cv - .35) * c.bump * (.62 + (u > 0 ? 1.1 : 0))) : cv * c.reb;
        const o = comp[i ^ 1]; F += (cc - o) * (h.fr ? c.arbF : c.arbR); if (F < 0) F = 0; if (F > 95000 * ms) F = 95000 * ms;
        if (cv > 1.6 && h.fHit !== 1) { h.fHit = 1; this.ev.push(['land', cv, i]); } if (cv < .3) h.fHit = 0;
        if (cv > 6 && over > 0 && this.damageOn && !(h.hC > this.time)) { h.hC = this.time + .15; this.hurt(i, (cv - 6) * (t.tr ? .045 : .09) / c.dmgRes); }
      } else { h.comp = Math.max(0, old - 2.6 * dt); h.cv = 0; }
      h.Fz = F; let Trq = Td[i], Fl = 0, Fs = 0;
      let brk = I.brk * c.brake * (h.fr ? c.bal : 1 - c.bal) / 2 * (h.bent > .6 ? .6 : 1); if (!h.fr) brk += I.hb * 2600 * (c.hbk || 1);
      if (h.on && F > 0) {
        on++; const toe = h.bent * .06 * (i % 2 ? 1 : -1), cs = h.fr ? ct : 1, sn = h.fr ? st : 0;
        // dirección de rodadura proyectada al plano del suelo
        let fx = -R[2] * cs + R[0] * (sn + toe), fy = -R[5] * cs + R[3] * (sn + toe), fz = -R[8] * cs + R[6] * (sn + toe); const dn = fx * S.nx + fy * S.ny + fz * S.nz; fx -= dn * S.nx; fy -= dn * S.ny; fz -= dn * S.nz; const l = 1 / Math.hypot(fx, fy, fz); fx *= l; fy *= l; fz *= l;
        const sx_ = fy * S.nz - fz * S.ny, sy_ = fz * S.nx - fx * S.nz, sz_ = fx * S.ny - fy * S.nx; // derecha
        const lx = h.x, ly = h.yExt + h.comp - Rw, lz = h.z; const wx = w[1] * lz - w[2] * ly, wy = w[2] * lx - w[0] * lz, wz = w[0] * ly - w[1] * lx;
        const cx = v[0] + R[0] * wx + R[1] * wy + R[2] * wz, cy = v[1] + R[3] * wx + R[4] * wy + R[5] * wz, cz = v[2] + R[6] * wx + R[7] * wy + R[8] * wz;
        const vx = cx * fx + cy * fy + cz * fz, vy = cx * sx_ + cy * sy_ + cz * sz_, Vr = Math.max(Math.abs(vx), 2.2);
        const sr = (h.om * Rw - vx) / Math.max(Vr, Math.abs(h.om * Rw) * .75), sa = vy / Vr;
        const tar = t.es && (S.surf === SURF.ROAD || S.surf === SURF.SIDE), px = tar ? .125 : .19, py = tar ? .135 : S.surf === SURF.ROAD ? .185 : .24, nx = sr / px, ny = sa / py, s = Math.hypot(nx, ny) + 1e-6;
        const ld = F / h.load / (c.lref || 1), mu = c.mu * (h.fr ? 1 : c.muR) * S.mu * clamp(1.05 - .055 * ld, .72, 1.03) * (c.raid ? 1 + .30 * (S.mud || 0) : 1) * (1 - .45 * h.flat) * (1 - .25 * h.bent);
        const f = Math.sin(1.32 * Math.atan(2.55 * s)), Fm = mu * F * f; Fl = Fm * nx / s; Fs = -Fm * ny / s;
        h.sx = Math.abs(sr); h.sy = Math.abs(sa); h.slip = Math.hypot((h.om * Rw - vx), vy); h.vx = vx;
        // rodadura + arado de la grava al ir cruzado
        const rr = (S.drag * (c.kart ? .5 : S.mud || S.wet ? c.raid ? .55 : 1.12 : 1) + .012 * h.flat * 6 + S.loose * .05 * Math.min(1, Math.abs(sa) * 1.5)) * F * clamp(vx / 2, -1, 1);
        if (this.assist.abs && I.brk > 0 && sr < -.2 && fwd > 4) brk *= clamp(1 - (-sr - .2) * 7, .12, 1);
        const gx_ = fx * (Fl - rr) + sx_ * Fs + S.nx * F, gy_ = fy * (Fl - rr) + sy_ * Fs + S.ny * F, gz_ = fz * (Fl - rr) + sz_ * Fs + S.nz * F;
        add(gx_, gy_, gz_, lx, ly, lz); h.fx = Fl; h.fy = Fs; h.gx = gx; h.gz = gz;
        Trq -= Fl * Rw; const slope = mu * F * Rw * Rw * 3.3 / px / Math.max(Vr, 3); // implícito
        const dO = Trq * dt / (Iw + slope * dt); let om = h.om + dO; const bd = brk * dt / (Iw + slope * dt * .6); om = Math.abs(om) <= bd ? (Math.abs(om) < bd ? 0 : om) : om - Math.sign(om) * bd;
        Tx += (om - h.om) * Iw / dt * 0; h.om = om;
      } else { h.sx = h.sy = 0; h.slip = 0; let om = h.om + Trq * dt / Iw; const bd = brk * dt / Iw; om = Math.abs(om) <= bd ? 0 : om - Math.sign(om) * bd; Tx += (om - h.om) * Iw / dt * 1; h.om = om; } // reacción en vuelo: gas levanta el morro, freno lo baja
      h.ang += h.om * dt;
      if (S.surf !== SURF.ROAD) roll++;
    }
    this.off = roll; this.on = on;
    // --- aerodinámica
    if (c.aero) { const o = this.thr > .85 && I.brk < .02 && fwd > 40 && Math.abs(w[1]) * sp < 7.5 ? 1 : 0; this.drs += clamp(o - this.drs, -dt * 9, dt * 5); } const kD = this.drs, ma = c.aero, CdA = ma ? c.CdA + (ma.CdA - c.CdA) * kD : c.CdA, ClF = ma ? c.ClF + (ma.ClF - c.ClF) * kD : c.ClF, ClR = ma ? c.ClR + (ma.ClR - c.ClR) * kD : c.ClR; // alerones activos
    const q = .6 * sp, ae = 1 - this.dmg.aero * .6; if (sp > .5) { Fx -= q * CdA * v[0]; Fy -= q * CdA * v[1]; Fz -= q * CdA * v[2]; }
    const vv = fwd > 0 ? fwd * fwd * .6 * ae * clamp(R[4], 0, 1) : 0, dF = vv * ClF, dR = vv * ClR; add(-R[1] * dF, -R[4] * dF, -R[7] * dF, 0, 0, -this.ax[0]); add(-R[1] * dR, -R[4] * dR, -R[7] * dR, 0, 0, this.ax[1]);
    add(-R[0] * vl[0] * sp * 1.15 * (c.kart ? .3 : 1), -R[3] * vl[0] * sp * 1.15 * (c.kart ? .3 : 1), -R[6] * vl[0] * sp * 1.15 * (c.kart ? .3 : 1), 0, .1, .22); // deriva aerodinámica lateral
    if (this.assist.esc && on > 1 && fwd > 5) { // ayuda: frena el trompo sin quitar la derrapada
      const yl = (c.hyb || c.ev || c.tcs ? 11 * c.mu + .0045 * (c.ClF + c.ClR) / 5.1 * (c.hyb ? 1 : 935 / c.mass) * fwd * fwd : 9.5) / fwd, want = -clamp(I.steer * lim * fwd / c.wb, -yl, yl), ex = w[1] - want, sl = clamp((Math.abs(beta) - .10) / .3, 0, 1), away = beta * w[1] > 0 ? 1 : .25; Ty -= ex * J_(c) * (1.1 + 4.5 * sl * away + 2.6 * clamp((fwd - 32) / 30, 0, 1)) * on / 4; // a alta velocidad se amortigua el coletazo
    }
    if (c.cg > .6 && R[4] > .25) { // coches altos: al levantar las ruedas de dentro, el control antivuelco y las manos del piloto la devuelven al suelo
      const W4 = this.wh, l = (W4[0].on || W4[2].on) && !W4[1].on && !W4[3].on, r = (W4[1].on || W4[3].on) && !W4[0].on && !W4[2].on; this.tip = l || r ? Math.min(1, (this.tip || 0) + dt * 5) : Math.max(0, (this.tip || 0) - dt * 8);
      if (l || r) Tz -= ((l ? 1 : -1) * c.mass * G * c.tf * (this.assist.esc || this.bt ? .26 : .12) + w[2] * c.I[2] * 3) * this.tip; }
    Tx -= w[0] * (40 + sp * 7) * dk; Ty -= w[1] * (30 + sp * 7) * dk; Tz -= w[2] * (30 + sp * 3) * dk;
    // --- carrocería contra el suelo
    let scr = 0; const near = this.wh.some(h => h.comp > c.travel * .8) || on < 4 || R[4] < .9;
    if (near) for (const l of this.pts) {
      const rx = R[0] * l[0] + R[1] * l[1] + R[2] * l[2], ry = R[3] * l[0] + R[4] * l[1] + R[5] * l[2], rz = R[6] * l[0] + R[7] * l[1] + R[8] * l[2], X = p[0] + rx, Y = p[1] + ry, Z = p[2] + rz;
      const gh = t.heightAt(X, Z, this.hint, false), pen = gh - Y; if (pen <= 0) continue;
      const wx = w[1] * l[2] - w[2] * l[1], wy = w[2] * l[0] - w[0] * l[2], wz = w[0] * l[1] - w[1] * l[0]; const cx = v[0] + R[0] * wx + R[1] * wy + R[2] * wz, cy = v[1] + R[3] * wx + R[4] * wy + R[5] * wz, cz = v[2] + R[6] * wx + R[7] * wy + R[8] * wz;
      const e = .4, nx = -(t.heightAt(X + e, Z, this.hint, false) - gh) / e, nz = -(t.heightAt(X, Z + e, this.hint, false) - gh) / e, nl = 1 / Math.hypot(nx, 1, nz), N = [nx * nl, nl, nz * nl];
      const vn = cx * N[0] + cy * N[1] + cz * N[2]; const kg = c.kart ? .12 : ms; let Fn = clamp(pen * 160000 - vn * (vn < 0 ? 7500 : 1800), 0, 70000) * kg;
      const tx = cx - vn * N[0], ty = cy - vn * N[1], tz = cz - vn * N[2], tl = Math.hypot(tx, ty, tz), k = -.52 * Fn / Math.max(tl, .6);
      add(N[0] * Fn + tx * k, N[1] * Fn + ty * k, N[2] * Fn + tz * k, l[0], l[1], l[2]); scr = Math.max(scr, tl * Math.min(1, Fn / (4000 * kg)));
      if (vn < -1.6 && !(this.gcd > this.time)) { this.gcd = this.time + .12; this.ev.push(['thud', -vn, l]); if (this.damageOn) this.bash(l, -vn * .45, N); }
    }
    this.scrape = scr;
    // --- integración
    const im = 1 / c.mass, ax = Fx * im, ay = Fy * im, az = Fz * im; v[0] += ax * dt; v[1] += ay * dt; v[2] += az * dt; p[0] += v[0] * dt; p[1] += v[1] * dt; p[2] += v[2] * dt;
    this.gforce[0] += ((R[0] * ax + R[3] * (ay + G) + R[6] * az) / G - this.gforce[0]) * .04; this.gforce[1] += ((R[1] * ax + R[4] * (ay + G) + R[7] * az) / G - this.gforce[1]) * .04; this.gforce[2] += ((R[2] * ax + R[5] * (ay + G) + R[8] * az) / G - this.gforce[2]) * .04;
    const J = c.I; Tx -= (J[2] - J[1]) * w[1] * w[2]; Ty -= (J[0] - J[2]) * w[2] * w[0]; Tz -= (J[1] - J[0]) * w[0] * w[1]; w[0] += Tx / J[0] * dt; w[1] += Ty / J[1] * dt; w[2] += Tz / J[2] * dt;
    const o = this.q, hx = w[0] * dt / 2, hy = w[1] * dt / 2, hz = w[2] * dt / 2, [X, Y, Z, Q] = o; o[0] = X + Q * hx + Y * hz - Z * hy; o[1] = Y + Q * hy + Z * hx - X * hz; o[2] = Z + Q * hz + X * hy - Y * hx; o[3] = Q - X * hx - Y * hy - Z * hz; const ql = 1 / Math.hypot(...o); for (let i = 0; i < 4; i++) o[i] *= ql;
    // --- vuelo
    if (on === 0) { this.air += dt; this.airD += Math.hypot(v[0], v[2]) * dt; } else if (on >= 2 && this.air > 0) { if (this.air > .22) { this.lastJump = { t: this.air, d: this.airD, at: this.time }; this.ev.push(['jump', this.airD, this.air]); } this.air = 0; this.airD = 0; }
    const lo = t.relocate(p[0], p[2], this.hint, t._o); if (lo.cut) { if (lo.cut > 22) this.ev.push(['cut', lo.cut * 2]); lo.cut = 0; } this.hint = lo.i; this.s = lo.i < 0 ? this.s : lo.s; this.d = lo.d;
    if (t.ka) t.collide(this); else if (this.world) this.collide(); if (this.riv) for (const r of this.riv) this.chocar(r, dt);
  }
  hurt(i, a) { const h = this.wh[i]; h.bent = Math.min(1, h.bent + a); if (a > .16 && Math.random() < a) { if (h.flat < 1) this.ev.push(['puncture', i]); h.flat = 1; } this.dmg.steer = clamp(this.dmg.steer + (h.fr ? (i ? 1 : -1) * a * .05 : 0), -.1, .1); }
  bash(l, dv, n) { // golpe en punto local l, con cambio de velocidad dv (m/s)
    const D = this.dmg, a = Math.max(0, dv - .9) / this.c.dmgRes; if (a <= 0) return; D.body = Math.min(1, D.body + a * .035); D.imp.push([l[0], l[1], l[2], a]); this.maxImpact = Math.max(this.maxImpact, dv);
    if (l[2] < this.front * .55) D.engine = Math.min(1, D.engine + Math.max(0, a - 2.2) * (this.c.id === 'l037' || this.c.mid ? .025 : .065)); else if (l[2] > this.rear * .5 && (this.c.id === 'l037' || this.c.mid)) D.engine = Math.min(1, D.engine + Math.max(0, a - 2.2) * .055);
    if (l[2] > this.rear * .6 || l[1] > .4) D.aero = Math.min(1, D.aero + a * .06);
    if (Math.abs(l[0]) > this.hw * .6 && Math.abs(l[2]) > .8) this.hurt((l[2] < 0 ? 0 : 2) + (l[0] > 0 ? 1 : 0), Math.max(0, a - 1.6) * .06);
  }
  impulse(X, Y, Z, nx, nz, mu, e, soft) { // choque con objeto fijo; normal horizontal hacia el coche
    const c = this.c, R = this.R, v = this.v, w = this.w, p = this.pos; const rx = X - p[0], ry = Y - p[1], rz = Z - p[2];
    const l = [R[0] * rx + R[3] * ry + R[6] * rz, R[1] * rx + R[4] * ry + R[7] * rz, R[2] * rx + R[5] * ry + R[8] * rz];
    const wx = w[1] * l[2] - w[2] * l[1], wy = w[2] * l[0] - w[0] * l[2], wz = w[0] * l[1] - w[1] * l[0]; const cx = v[0] + R[0] * wx + R[1] * wy + R[2] * wz, cy = v[1] + R[3] * wx + R[4] * wy + R[5] * wz, cz = v[2] + R[6] * wx + R[7] * wy + R[8] * wz;
    const vn = cx * nx + cz * nz; if (vn >= 0) return 0; const tx = -nz, tz = nx, vt = cx * tx + cz * tz;
    const eff = (ax, ay, az) => { const a = R[0] * ax + R[3] * ay + R[6] * az, b = R[1] * ax + R[4] * ay + R[7] * az, d = R[2] * ax + R[5] * ay + R[8] * az, X_ = l[1] * d - l[2] * b, Y_ = l[2] * a - l[0] * d, Z_ = l[0] * b - l[1] * a; return 1 / c.mass + X_ * X_ / c.I[0] + Y_ * Y_ / c.I[1] + Z_ * Z_ / c.I[2]; };
    let jn = -(1 + e) * vn / eff(nx, 0, nz); if (soft) jn = Math.min(jn, soft); let jt = -vt / eff(tx, 0, tz); jt = clamp(jt, -mu * jn, mu * jn);
    const ix = nx * jn + tx * jt, iz = nz * jn + tz * jt; v[0] += ix / c.mass; v[2] += iz / c.mass; const a = R[0] * ix + R[6] * iz, b = R[1] * ix + R[7] * iz, d = R[2] * ix + R[8] * iz;
    w[0] += (l[1] * d - l[2] * b) / c.I[0]; w[1] += (l[2] * a - l[0] * d) / c.I[1]; w[2] += (l[0] * b - l[1] * a) / c.I[2]; return { dv: Math.hypot(ix, iz) / c.mass, l, vn: -vn };
  }
  // empujón que llega de otro jugador: impulso horizontal en un punto local
  golpe(ix, iz, l) { const c = this.c, R = this.R, a = R[0] * ix + R[6] * iz, b = R[1] * ix + R[7] * iz, d = R[2] * ix + R[8] * iz; this.v[0] += ix / c.mass; this.v[2] += iz / c.mass; this.w[0] += (l[1] * d - l[2] * b) / c.I[0]; this.w[1] += (l[2] * a - l[0] * d) / c.I[1]; this.w[2] += (l[0] * b - l[1] * a) / c.I[2]; const dv = Math.hypot(ix, iz) / c.mass; if (dv > .4) { this.ev.push(['crash', dv, l, { kind: 'car' }]); if (this.damageOn) this.bash(l, dv * .5); } }
  // choque con el coche de otro jugador: dos cajas con su masa; cada uno se lleva su parte del golpe
  chocar(r, dt) {
    const P = r.p, L = r.lin, p = this.pos; P[0] += L[0] * dt; P[1] += L[1] * dt; P[2] += L[2] * dt; if (!r.solid) return; const o = r.car, c = this.c, dx = p[0] - P[0], dz = p[2] - P[2]; if (dx * dx + dz * dz > 170) return;
    const y0 = p[1] - c.cg + .12, y1 = p[1] - c.cg + c.Ht, Y0 = P[1] - o.c.cg + .12, Y1 = P[1] - o.c.cg + o.c.Ht; if (y0 > Y1 - .12 || Y0 > y1 - .12) return;
    const box = (q, R, k) => { let fx = -R[2], fz = -R[8]; const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n; const m = -(k.front + k.rear) / 2, l = (k.rear - k.front) / 2 * .97, w = k.hw * .97; return [q[0] + fx * m, q[2] + fz * m, fx, fz, l, w]; }, A = box(p, this.R, this), B = box(P, o.R, o), Dx = A[0] - B[0], Dz = A[1] - B[1];
    let pen = 1e9, nx = 0, nz = 0; for (const [ax, az] of [[A[2], A[3]], [-A[3], A[2]], [B[2], B[3]], [-B[3], B[2]]]) { const ra = A[4] * Math.abs(A[2] * ax + A[3] * az) + A[5] * Math.abs(A[2] * az - A[3] * ax), rb = B[4] * Math.abs(B[2] * ax + B[3] * az) + B[5] * Math.abs(B[2] * az - B[3] * ax), d = Dx * ax + Dz * az, e = ra + rb - Math.abs(d); if (e <= 0) return; if (e < pen) { pen = e; const s = d < 0 ? -1 : 1; nx = ax * s; nz = az * s; } }
    const im = 1 / c.mass, iM = 1 / r.m, sh = im / (im + iM), up = Math.min(Y1 - y0, y1 - Y0); if (up < .4 && up < pen && Math.abs(p[1] - P[1]) > .45) { if (p[1] > P[1]) { p[1] += up * Math.min(1, dt * 40); if (this.v[1] < o.v[1]) this.v[1] = o.v[1]; } return; } // uno encima del otro
    let X = 0, Z = 0, n = 0; for (const [U, W] of [[A, B], [B, A]]) for (const a of [-1, 1]) for (const b of [-1, 1]) { const x = U[0] + U[2] * U[4] * a - U[3] * U[5] * b, z = U[1] + U[3] * U[4] * a + U[2] * U[5] * b, ex = x - W[0], ez = z - W[1]; if (Math.abs(ex * W[2] + ez * W[3]) <= W[4] + .04 && Math.abs(ex * W[3] - ez * W[2]) <= W[5] + .04) { X += x; Z += z; n++; } } if (n) { X /= n; Z /= n; } else { X = (A[0] + B[0]) / 2; Z = (A[1] + B[1]) / 2; }
    const k = Math.min(pen, .5) * Math.min(1, dt * 38); p[0] += nx * k * sh; p[2] += nz * k * sh; P[0] -= nx * k * (1 - sh); P[2] -= nz * k * (1 - sh); r.dp[0] -= nx * k * (1 - sh); r.dp[2] -= nz * k * (1 - sh);
    const R = this.R, v = this.v, w = this.w, Y = clamp((p[1] + P[1]) / 2, p[1] - .12, p[1] + .12) - p[1], rx = X - p[0], rz = Z - p[2], l = [R[0] * rx + R[3] * Y + R[6] * rz, R[1] * rx + R[4] * Y + R[7] * rz, R[2] * rx + R[5] * Y + R[8] * rz], w0 = this.toW([w[1] * l[2] - w[2] * l[1], w[2] * l[0] - w[0] * l[2], w[0] * l[1] - w[1] * l[0]]), Rx = X - P[0], Rz = Z - P[2], wy = o.R[3] * o.w[0] + o.R[4] * o.w[1] + o.R[5] * o.w[2];
    const cx = v[0] + w0[0] - o.v[0] - wy * Rz, cz = v[2] + w0[2] - o.v[2] + wy * Rx, vn = cx * nx + cz * nz; if (vn >= 0) return; const tx = -nz, tz = nx, vt = cx * tx + cz * tz;
    const eff = (x, z) => { const a = R[0] * x + R[6] * z, b = R[1] * x + R[7] * z, d = R[2] * x + R[8] * z, i = l[1] * d - l[2] * b, j = l[2] * a - l[0] * d, h = l[0] * b - l[1] * a, q = Rz * x - Rx * z; return im + i * i / c.I[0] + j * j / c.I[1] + h * h / c.I[2] + iM + q * q / r.Iy; };
    const jn = Math.min(-1.12 * vn / eff(nx, nz), 14 * c.mass), jt = clamp(-vt / eff(tx, tz), -.28 * jn, .28 * jn), ix = nx * jn + tx * jt, iz = nz * jn + tz * jt, a = R[0] * ix + R[6] * iz, b = R[1] * ix + R[7] * iz, d = R[2] * ix + R[8] * iz; v[0] += ix * im; v[2] += iz * im; w[0] += (l[1] * d - l[2] * b) / c.I[0]; w[1] += (l[2] * a - l[0] * d) / c.I[1]; w[2] += (l[0] * b - l[1] * a) / c.I[2];
    const t = performance.now(), bx = -ix * iM, bz = -iz * iM; r.dv[0] += bx; r.dv[2] += bz; o.v[0] += bx; o.v[2] += bz; r.log.push([t, ix, iz]); if (r.log.length > 400) r.log.splice(0, 200); r.jx += ix; r.jz += iz; r.jt ||= t; const O = o.R, lx = [O[0] * Rx + O[6] * Rz, .05, O[2] * Rx + O[8] * Rz]; r.jp = lx;
    const dv = Math.hypot(ix, iz) * im, DV = Math.hypot(bx, bz); if (dv > .35 && (!r.cool || dv > r.cd * 1.5)) { r.cd = dv; r.cool = .2; this.ev.push(['crash', dv, l, { kind: 'car', x: X, y: p[1], z: Z }]); if (this.damageOn) this.bash(l, dv * .5); } if (DV > 1) r.def = [lx, DV];
  }
  collide() {
    const p = this.pos, R = this.R, L = this.world.near(p[0], p[2]); if (!L) return; let fx = -R[2], fz = -R[8]; const n = Math.hypot(fx, fz); if (n < .3) return; fx /= n; fz /= n; const rx = -fz, rz = fx;
    for (const o of L) {
      if (o.gone) continue; const dx = o.x - p[0], dz = o.z - p[2];
      if (o.box) { // edificio u objeto rectangular
        if (dx * dx + dz * dz > (o.box + 3.2) ** 2 || p[1] - .6 > o.y + o.h) continue;
        for (const [a, b] of [[-1, 1], [1, 1], [-1, -1], [1, -1], [-1, 0], [1, 0], [0, 1], [0, -1]]) {
          const X = p[0] + rx * a * this.hw + fx * (b > 0 ? -this.front : b < 0 ? -this.rear : 0), Z = p[2] + rz * a * this.hw + fz * (b > 0 ? -this.front : b < 0 ? -this.rear : 0);
          const u = (X - o.x) * o.c + (Z - o.z) * o.s_, w = -(X - o.x) * o.s_ + (Z - o.z) * o.c, pu = o.hl - Math.abs(u), pw = o.hw - Math.abs(w); if (pu <= 0 || pw <= 0) continue;
          let nx, nz, pen; if (pu < pw) { const s = Math.sign(u); nx = o.c * s; nz = o.s_ * s; pen = pu; } else { const s = Math.sign(w); nx = -o.s_ * s; nz = o.c * s; pen = pw; }
          const r = this.impulse(X, p[1] - .05, Z, nx, nz, .45, .12, o.soft); if (o.soft && r && r.vn > 3) { o.gone = true; this.ev.push(['break', r.vn, o]); } else { p[0] += nx * pen; p[2] += nz * pen; }
          if (r && r.dv > .4) { this.ev.push(['crash', r.dv, r.l, o]); if (this.damageOn) this.bash(r.l, r.dv); }
        } continue;
      }
      const u = dx * rx + dz * rz, w = dx * fx + dz * fz, cu = clamp(u, -this.hw, this.hw), cw = clamp(w, -this.rear, -this.front); let ex = u - cu, ew = w - cw; const d2 = ex * ex + ew * ew; if (d2 > o.r * o.r) continue;
      const lowY = p[1] - this.c.cg + (this.c.clr || .2) * R[4]; if (lowY > o.y + o.h || p[1] + 1.2 < o.y) continue;
      let d = Math.sqrt(d2), nl, nw, pen; if (d > 1e-4) { nl = -ex / d; nw = -ew / d; pen = o.r - d; } else { const pu = this.hw - Math.abs(u), pw = w > 0 ? -this.front - w : this.rear + w; if (pu < pw) { nl = -Math.sign(u || 1); nw = 0; pen = pu + o.r; } else { nl = 0; nw = -Math.sign(w); pen = pw + o.r; } }
      const nx = rx * nl + fx * nw, nz = rz * nl + fz * nw, X = p[0] + rx * cu + fx * cw, Z = p[2] + rz * cu + fz * cw;
      const r = this.impulse(X, Math.min(p[1] + .1, o.y + o.h), Z, nx, nz, .4, .1, o.soft);
      if (o.soft) { if (r) { o.gone = true; this.ev.push(['break', r.vn, o]); if (this.damageOn && r.dv > .5) this.bash(r.l, r.dv); } }
      else { p[0] += nx * pen; p[2] += nz * pen; if (r && r.dv > .35) { this.ev.push(['crash', r.dv, r.l, o]); if (this.damageOn) this.bash(r.l, r.dv); } }
    }
  }
  setGear(g) { if (g === this.gear || g < -1 || g > this.c.topV.length || this.shift > 0) return false; const up = g > this.gear; if (g > 0 && !up && this.gear > 0) { const r = this.fwd / this.c.R * this.ratio[g - 1] * 30 / Math.PI; if (r > this.c.redline + 200) return false; } this.gear = g; this.shift = this.c.shiftT * (up ? 1 : 1.15); this.shiftCd = .28; if (!this.c.ev) this.ev.push(['shift', up ? 1 : -1]); return true; }
  autoGear(rpm, fwd, sync) {
    if (this.shift > 0 || this.shiftCd > 0) return; const I = this.in, c = this.c, g = this.gear;
    if (g < 1) { if (I.thr > .1 && !I.rev && fwd > -1.5) this.setGear(1); return; }
    if (I.rev && fwd < 1.2) { this.setGear(-1); return; }
    const s = sync * 30 / Math.PI, gs = Math.max(fwd, Math.hypot(this.v[0], this.v[2]) * .96), road = gs / c.R * this.ratio[g - 1] * 30 / Math.PI;
    if (g < c.topV.length && s > c.shiftUp && (road > c.shiftUp * .82) && this.thr > .3 && this.on > 1) { this.setGear(g + 1); return; }
    if (g > 1) { const dn = gs / c.R * this.ratio[g - 2] * 30 / Math.PI, lim = c.shiftUp * (I.brk > .2 ? .88 : .76); if (dn < lim) this.setGear(g - 1); }
  }
}

// Piloto automático: traza la carretera real con perfil de velocidad. Se usa para probar y para el modo demostración.
export class Bot {
  constructor(car, track, skill = 1) {
    if (track.ka) { this.initKa(car, track, skill); return; }
    this.car = car; car.bt = 1; this.t = track; const n = track.n, c = car.c, V = this.V = new Float64Array(n), kb = (track.es ? .93 : 1) * (c.bot ? c.bot[track.nu ? 2 : track.es ? 1 : 0] : 1) * (c.split === 1 ? .80 : c.split ? c.id === 'p205' ? (track.es ? .92 : .90) : c.id === 'impreza' && track.es ? .96 : 1 : .95), aLat = 9.3 * c.mu * skill * track.grip * kb, dec = 7.4 * skill * c.mu * track.grip * kb * (track.es ? .85 : 1);
    const soft = track.nu || track.gw || track.dr ? [] : track.es ? [[2270, 2335], [2990, 3045], [8300, 8378], [14470, 14515]] : track.ba ? [...track.d.wh.map(([a, l]) => [a - 5, a + l + 10]), ...track.d.ram.map(a => [a - 25, a + 20]), [7240, 7300]] : track.tr ? track.d.wh.map(([a, l]) => [a - 5, a + l + 10]) : [[9740, 9790], [17120, 17320]]; // tramos con muros o desniveles donde se guarda margen
    // trazada: usa el ancho interior en curvas
    const O = this.O = new Float64Array(n); for (let i = 0; i < n; i++) { const r = 14; let a = 0, w = 0; for (let k = -r; k <= r; k++) { const j = clamp(i + k, 0, n - 1), q = r + 1 - Math.abs(k); a += track.KS[j] * q; w += q; } a /= w; let b = 0; w = 0; for (let k = -45; k <= 45; k += 3) { const j = clamp(i + k, 0, n - 1); b += track.KS[j]; w++; } b /= w; O[i] = clamp((a - b * .55) * 190, -1, 1) * (track.HW[i] - (track.cold2[i] ? 2.1 : Math.max(1.15, c.W / 2 + .22))); }
    if (track.nu) this.line(O, i => track.HW[i] - c.W / 2 - .25); const df = track.nu ? .6 * ((c.ClF || 0) + (c.ClR || 0)) * c.mu * track.grip * .85 / c.mass : 0;
    if (track.es && !track.nu && !track.gw && !track.dr) for (let i = track.idx(8345); i <= track.idx(8385); i++) O[i] += .9; // el pretil muerde el interior
    if (!track.nu) for (let k = 0; k < 6; k++) for (let i = 1; i < n - 1; i++) O[i] = (O[i - 1] + O[i] * 2 + O[i + 1]) / 4;
    const LX = this.LX = new Float64Array(n), LZ = this.LZ = new Float64Array(n); for (let i = 0; i < n; i++) { LX[i] = track.X[i] - track.TZ[i] * O[i]; LZ[i] = track.Z[i] + track.TX[i] * O[i]; }
    const K = track.nu || c.road ? new Float64Array(n) : null, kvS = new Float64Array(n); for (let i = 0; i < n; i++) { let q = 0; for (let k = -5; k <= 5; k++) q += track.KV[clamp(i + k, 0, n - 1)]; kvS[i] = q / 11; }
    for (let i = 0; i < n; i++) { const m_ = 6, a = Math.max(0, i - m_), b = Math.min(n - 1, i + m_), x1 = LX[i] - LX[a], z1 = LZ[i] - LZ[a], x2 = LX[b] - LX[i], z2 = LZ[b] - LZ[i], l1 = Math.hypot(x1, z1) || 1, l2 = Math.hypot(x2, z2) || 1; const k = Math.abs(Math.asin(clamp((x1 * z2 - z1 * x2) / l1 / l2, -1, 1))) / ((l1 + l2) / 2); const kv = kvS[i], m = aLat / G; if (K) K[i] = k; let v = Math.sqrt(aLat / Math.max(k - df - m * Math.max(-.02, Math.min(kv, .002)) * (track.nu ? .8 : 1), 1e-4)); if (kv < -.004) { let q = 0; for (let k = 3; k < 48; k++) q = Math.max(q, Math.abs(track.KS[clamp(i + k, 0, n - 1)])); v = Math.min(v, Math.sqrt((q < 1 / 280 ? 34 : 17.5) * skill * (track.es && !c.kart ? 1 : c.hop || 1) / Math.max(1e-5, -kv - (c.hyb || c.ev ? .6 * (c.ClF + c.ClR) / c.mass * .5 : 0)))); } if (k > 1 / 16) v *= .86; for (const [p, q] of soft) if (i >= track.idx(p) && i <= track.idx(q)) v *= .92; if (track.tr) { v *= Math.sqrt(1 - .30 * track.MD[i]); for (const [q] of track.FD) if (Math.abs(i * 2 - track.pre - q) < 14) v = Math.min(v, 17); } V[i] = Math.min(v, c.topV[c.topV.length - 1] / 3.6); }
    if (c.vmax) for (let i = 0; i < n; i++) V[i] = Math.min(V[i], (c.vmax > 90 ? c.vmax / 3.6 : c.vmax) * .995);
    for (let i = n - 2; i >= 0; i--) V[i] = Math.min(V[i], Math.sqrt(V[i + 1] ** 2 + 4 * ((track.tr ? Math.max(1.6, dec * (.92 - .28 * track.MD[i]) + G * Math.min(0, track.G[i])) : dec) * (K ? Math.sqrt(Math.max(.06, 1 - (V[i + 1] ** 2 * Math.max(0, K[i] - df) / aLat) ** 2)) : 1) + V[i + 1] ** 2 * (df + .6 * c.CdA / c.mass * (track.nu ? 1 : 0))) * clamp(1 + V[i + 1] ** 2 * kvS[i] / G, .12, 1.15))); this.stuck = 0;
  }
  line(O, W) { // trazada de circuito: curvatura mínima dentro del ancho, de lo grueso a lo fino
    const t = this.t, n = O.length; let S = 32, o = null; for (; S >= 1; S /= 2) { const m = Math.floor((n - 1) / S) + 1, X = new Float64Array(m), Z = new Float64Array(m), N = new Float64Array(m * 2), w = new Float64Array(m), a = new Float64Array(m); for (let k = 0; k < m; k++) { const i = k * S; X[k] = t.X[i]; Z[k] = t.Z[i]; N[k * 2] = -t.TZ[i]; N[k * 2 + 1] = t.TX[i]; let q = 1e9; for (let j = Math.max(0, i - S / 2); j <= Math.min(n - 1, i + S / 2); j++) q = Math.min(q, W(j)); w[k] = q; if (o) { const u = Math.min(o.length - 1, k >> 1), v = Math.min(o.length - 1, u + 1); a[k] = k & 1 ? (o[u] + o[v]) / 2 : o[u]; } }
      const px = k => X[k] + N[k * 2] * a[k], pz = k => Z[k] + N[k * 2 + 1] * a[k]; for (let it = 0; it < (S > 4 ? 260 : S > 1 ? 120 : 40); it++) for (let k = 2; k < m - 2; k++) { const gx = px(k - 2) - 4 * px(k - 1) - 4 * px(k + 1) + px(k + 2), gz = pz(k - 2) - 4 * pz(k - 1) - 4 * pz(k + 1) + pz(k + 2), bx = -gx / 6 - X[k], bz = -gz / 6 - Z[k], q = bx * N[k * 2] + bz * N[k * 2 + 1]; a[k] += (clamp(q, -w[k], w[k]) - a[k]) * 1.2; a[k] = clamp(a[k], -w[k], w[k]); } o = a; }
    for (let i = 0; i < n; i++) O[i] = o[Math.min(i, o.length - 1)];
  }
  // circuito de karting: se trabaja con una vuelta cerrada a pasos de medio metro
  initKa(car, t, skill) {
    this.car = car; this.t = t; this.stuck = 0; const c = car.c, N = t.lapN, n = t.n, st = t.step, sk = c.kart ? KA.mu : c.hyb || c.ev ? .80 : c.road ? .74 : c.split ? .72 : .64, aL = G * c.mu * t.grip * sk * skill, aB = aL * (c.kart ? KA.br : .62), aX = c.kart ? 4 : 5;
    const m = N * 3, tr = { X: t.X, Z: t.Z, TX: t.TX, TZ: t.TZ, HW: t.HW }, o3 = new Float64Array(m), wd = i => Math.max(.25, t.HW[i] - c.W / 2 - (c.kart ? .22 : .30)); this.line.call({ t: tr }, o3, wd);
    const O = this.O = new Float64Array(n), LX = this.LX = new Float64Array(n), LZ = this.LZ = new Float64Array(n), V = this.V = new Float64Array(n), K = this.K = new Float64Array(n); for (let i = 0; i < n; i++) { const o = O[i] = o3[N + i % N]; LX[i] = t.X[i] - t.TZ[i] * o; LZ[i] = t.Z[i] + t.TX[i] * o; }
    const at = (A, i) => A[((i % N) + N) % N], q = c.kart ? 4 : 5, v = new Float64Array(N); for (let i = 0; i < N; i++) { const x1 = at(LX, i) - at(LX, i - q), z1 = at(LZ, i) - at(LZ, i - q), x2 = at(LX, i + q) - at(LX, i), z2 = at(LZ, i + q) - at(LZ, i), a = Math.hypot(x1, z1), b = Math.hypot(x2, z2), k = Math.asin(clamp((x1 * z2 - z1 * x2) / a / b, -1, 1)) / ((a + b) / 2); K[i] = k; v[i] = Math.min(Math.sqrt(aL / Math.max(Math.abs(k), 1e-3)), c.topV[c.topV.length - 1] / 3.6); }
    for (let i = N * 2 - 1; i >= 0; i--) { const a = i % N, b = (i + 1) % N, g = Math.min(1, v[b] ** 2 * Math.abs(K[a]) / aL); v[a] = Math.min(v[a], Math.sqrt(v[b] ** 2 + 2 * st * aB * Math.sqrt(Math.max(.05, 1 - g * g)))); } for (let i = 0; i < n; i++) { V[i] = v[i % N]; K[i] = K[i % N]; }
  }
  driveKa(dt) {
    const c = this.car, t = this.t, k = c.c, R = c.R, i = Math.max(0, c.hint), sp = Math.max(1.5, c.speed), la = k.kart ? 1.5 + sp * .24 : 2.6 + sp * .28, j = Math.min(t.n - 1, Math.round(i + la / t.step)), dx = this.LX[j] - c.pos[0], dz = this.LZ[j] - c.pos[2], D = Math.hypot(dx, dz), vx = c.v[0], vz = c.v[2], f = dx * -R[2] + dz * -R[8], r = dx * R[0] + dz * R[6];
    const cr = c.speed > 3 ? (vx * dz - vz * dx) / (Math.hypot(vx, vz) * D) : r / Math.hypot(f, r), kr = 2 * cr / D, lim = k.steer * Math.PI / 180 * clamp(1.12 - c.speed / 62, .42, 1), bt = c.fwd > 3 ? Math.atan2(vx * R[0] + vz * R[6], c.fwd) : 0;
    let s = (Math.atan(kr * k.wb) * 1.25 + (kr * sp + c.w[1]) * (k.kart ? KA.yr : .16) + bt * (k.kart ? .5 : .35)) / lim; { const m = (Math.atan(Math.min(Math.abs(kr), 1.25 * G * k.mu * t.grip / (sp * sp)) * k.wb) + .15) / lim; s = clamp(s, -m, m); } if (!c.on) s = 0; c.in.steer += clamp(clamp(s, -1, 1) - c.in.steer, -dt * 8, dt * 8);
    const tv = this.V[Math.min(t.n - 1, i + Math.round(sp * .06 / t.step))], e = tv - c.speed; let T = clamp(e * .7 + .4, 0, 1), B = e < -.4 ? clamp(-e * .45, 0, 1) : 0; const g = Math.min(1, Math.abs(kr) * sp * sp / (G * k.mu * t.grip * .9)); T = Math.min(T, 1.12 - g * (k.kart ? .45 : .75)); const sl = Math.max(c.wh[2].sx, c.wh[3].sx, k.split ? c.wh[0].sx : 0); if (sl > .12) T *= clamp(1.35 - sl * 2.6, .15, 1); const be = Math.abs(bt); if (be > .12) T *= clamp(1 - (be - .12) * 3, .2, 1); if (be > .07) B *= clamp(1 - (be - .07) * 5, .1, 1);
    // atascado contra algo: marcha atrás un momento
    if (c.speed < .7 && c.time > (this.t0 ??= c.time) + 3) this.stuck += dt; else if (!(this.rv > 0)) this.stuck = 0; if (this.stuck > 1.1) { this.rv = 1.3; this.stuck = 0; } if (this.rv > 0) { this.rv -= dt; c.in.rev = true; if (c.gear !== -1) c.setGear(-1); T = .55; B = 0; c.in.steer = -Math.sign(cr || 1); } else if (c.in.rev) { c.in.rev = false; c.setGear(1); }
    c.in.thr = T; c.in.brk = B; c.in.hb = 0;
  }
  drive(dt) {
    if (this.t.ka) { this.driveKa(dt); return; }
    const c = this.car, t = this.t, i = Math.max(0, c.hint), sp = Math.max(2, c.speed), la = clamp(4 + sp * .34, 6, 24) / 2, j = clamp(Math.round(i + la), 0, t.n - 1), dx = this.LX[j] - c.pos[0], dz = this.LZ[j] - c.pos[2], R = c.R;
    const f = dx * -R[2] + dz * -R[8], r = dx * R[0] + dz * R[6], vx = c.v[0], vz = c.v[2], cr = c.speed > 4 ? (vx * dz - vz * dx) / (Math.hypot(vx, vz) * Math.hypot(dx, dz)) : r / Math.hypot(f, r);
    const L = c.c.wb, D = Math.hypot(dx, dz), kReq = 2 * cr / D, mx = c.c.steer * Math.PI / 180, lim = mx * clamp(1.12 - c.speed / 62, .42, 1); const yr = -c.w[1], want = kReq * sp;
    const bt = c.fwd > 4 ? Math.atan2(vx * R[0] + vz * R[6], c.fwd) : 0; let st = (Math.atan(kReq * L) * 1.3 + (want - yr) * (c.c.road ? .21 : c.c.split ? .15 : .24) + bt * (c.c.road ? .45 : c.c.split ? .1 : .3)) / lim; if (c.on === 0) st = 0; else if ((t.ba || t.tr || c.c.raid && !t.es) && sp > 9) { const bf = bt + yr * L * .5 / sp, m = .28; st = clamp(st, (bf - m) / lim, (bf + m) / lim); } // sin arrastrar las ruedas delanteras
    c.in.steer += clamp(clamp(st, -1, 1) - c.in.steer, -dt * 7, dt * 7); const tv = this.V[clamp(i + Math.round(sp * .05), 0, t.n - 1)], e = tv - c.speed;
    let T = clamp(e * .5 + .35, 0, 1), B = e < -.6 ? clamp(-e * .3, 0, 1) : 0; const sl = Math.max(c.wh[2].sx, c.wh[3].sx, c.wh[0].sx); if (sl > .25) T *= clamp(1.4 - sl * 1.6, .25, 1); const be = Math.abs(Math.atan2(c.v[0] * R[0] + c.v[2] * R[6], Math.max(1, c.fwd))); const b0 = c.c.split ? .22 : .1; if (be > b0) T *= clamp(1 - (be - b0) * (c.c.split ? 1.7 : 3.2), .15, 1); if (!c.c.split) { const g = Math.min(1, Math.abs(kReq) * sp * sp / 8); T = Math.min(T, 1.05 - g * .55); if (sl > .14) T *= clamp(1.35 - sl * 2.5, .2, 1); } if (c.c.road && c.c.split) { const g = Math.min(1, Math.abs(kReq) * sp * sp / 9); T = Math.min(T, 1.3 - g * (.95 - .35 * clamp(sp / 60, 0, 1))); if (sl > .12) T *= clamp(1.3 - sl * 2.5, .2, 1); } if (c.c.id === 'p205') T = Math.min(T, 1.12 - Math.min(1, Math.abs(kReq) * sp * sp / 7) * .52); const off = Math.abs(c.d) - t.HW[i]; if (off > .4 && c.speed > 14) { T = Math.min(T, .15); if (off > 1.5) B = Math.max(B, .35); }
    if (t.tr && sp < 11 && t.G[i] > .07 && e > 1 && be < .4) T = Math.max(T, .7); // rampa de barro: gas sostenido
    if (c.on === 0) { B = 0; T = Math.min(T, .5); } if (c.c.road && be > .06) B *= clamp(1 - (be - .06) * 7, 0, 1); c.in.thr = T; c.in.brk = B; c.in.hb = 0;
  }
}

// Filtro del teclado: convierte pulsaciones en un giro progresivo. Lo comparten el juego y las pruebas.
export function keySteer(s0, st, speed, dt) { const r = (st && Math.sign(st) !== Math.sign(s0) || !st ? 6.5 - 2 * clamp((speed - 40) / 30, 0, 1) : 4.4 - 1.8 * Math.min(1, speed / 45) - .8 * clamp((speed - 45) / 25, 0, 1)) * dt; return s0 + clamp(st - s0, -r, r); }
