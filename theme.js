// Lo que distingue a cada tramo: luz, bruma, suelos, especies y casas
export const THEMES = {
  fi: {
    sky: 'sky_fi', el: 47.9, az: [-.52, .54], skyGain: 1.3, skyTint: [.86, 1.0, 1.02], ground: [.075, .10, .04], sun: [10.2, 9.3, 7.9], env: 1.35, exposure: .92, grade: [1.03, 1.0, .95],
    fog: [.50, .66, .86], fogSun: [1.0, .85, .60], cloud: .42, fogD: .00023, fogK: .0045, fogY: 110, gr: 'g_fi', grass: 'gr_fi',
    trees: ['spruce1', 'spruce2', 'spruce3', 'pine1', 'birch1', 'birch2', 'broad', 'willow', 'bush3'], bark: [0, 0, 0, 1, 2, 2, 3, 5, 5], rad: [.17, .16, .07, .19, .13, .11, .2, 0, 0], bush: [0, 0, 0, 0, 0, 0, 0, 1, 1],
    scale: [1.12, 1.18, .8, 1.05, 1.0, 1.0, 1.0, 1.0, 1.0], canopy: [[.030, .046, .016], [.020, .026, .010]], canopyH: 11
  },
  es: {
    sky: 'sky_es', el: 40.9, az: [-.62, .50], skyGain: 1.05, skyTint: [.86, .98, 1.10], ground: [.17, .14, .09], sun: [11.0, 9.7, 7.7], env: 1.3, exposure: .80, grade: [1.03, 1.0, .95],
    fog: [.56, .66, .80], fogSun: [1.2, .95, .62], fogD: .00020, fogK: .0025, fogY: 200, gr: 'g_es', grass: 'gr_es',
    trees: ['aleppo1', 'aleppo2', 'oak', 'olive', 'hazel', 'broad', 'cypress', 'bush1', 'bush2', 'bush3', 'vine'], bark: [1, 1, 4, 4, 5, 3, 5, 5, 5, 5, 5], rad: [.17, .12, .3, .3, .08, .2, .3, 0, 0, 0, .04], bush: [0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0],
    scale: [.85, .95, .85, .95, 1, .9, .9, 1, 1, 1, 1], canopy: [[.045, .050, .020], [.028, .026, .012]], canopyH: 5
  }  ,
  ba: { // Teruel, tarde seca de julio: sol bajo, bruma de polvo y sabinas dispersas
    sky: 'sky_es', el: 36, az: [-.62, .50], skyGain: 1.08, skyTint: [.92, .98, 1.05], ground: [.26, .20, .12], sun: [12.0, 10.0, 7.4], env: 1.3, exposure: .78, grade: [1.05, 1.0, .92],
    fog: [.66, .66, .68], fogSun: [1.3, 1.0, .66], fogD: .00022, fogK: .0025, fogY: 1090, gr: 'g_es', grass: 'gr_es', imp: 'es',
    trees: ['aleppo1', 'aleppo2', 'oak', 'olive', 'hazel', 'broad', 'cypress', 'bush1', 'bush2', 'bush3', 'vine'], bark: [1, 1, 4, 4, 5, 3, 5, 5, 5, 5, 5], rad: [.17, .12, .3, .3, .08, .2, .3, 0, 0, 0, .04], bush: [0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0],
    scale: [.62, .66, .55, .6, 1, .9, .5, .9, .85, .8, 1], canopy: [[.070, .070, .034], [.034, .030, .014]], canopyH: 3
  },
  tr: { // Transilvania después de la tormenta: luz filtrada, niebla en los valles y hayedo empapado
    sky: 'sky_fi', el: 33, az: [-.55, .52], skyGain: .82, skyTint: [1.0, 1.0, 1.0], grey: .80, ground: [.055, .065, .035], sun: [6.6, 5.9, 4.8], env: 1.15, exposure: 1.02, grade: [1.02, 1.0, .95],
    fog: [.60, .66, .70], fogSun: [.95, .82, .62], cloud: .62, fogD: .00055, fogK: .0075, fogY: 560, gr: 'g_fi', grass: 'gr_fi', imp: 'nu',
    trees: ['spruce1', 'spruce2', 'spruce3', 'pine1', 'birch1', 'birch2', 'broad', 'oak', 'hazel', 'bush3', 'bush1'], bark: [0, 0, 0, 1, 2, 3, 3, 4, 5, 5, 5], rad: [.17, .16, .07, .19, .13, .11, .2, .3, .08, 0, 0], bush: [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1],
    scale: [1.05, 1.05, .9, 1, 1, 1, 1.05, .95, 1, 1, 1], canopy: [[.032, .052, .016], [.022, .030, .010]], canopyH: 15
  },
  nu: { // Eifel, tarde de verano con nubes altas
    sky: 'sky_fi', el: 44, az: [.70, .30], skyGain: 1.25, skyTint: [.88, 1.0, 1.04], ground: [.08, .10, .045], sun: [10.4, 9.4, 7.8], env: 1.32, exposure: .90, grade: [1.03, 1.0, .95],
    fog: [.50, .64, .82], fogSun: [1.05, .86, .60], fogD: .00020, fogK: .0032, fogY: 420, gr: 'g_nu', grass: 'gr_fi',
    trees: ['spruce1', 'spruce2', 'spruce3', 'pine1', 'birch1', 'birch2', 'broad', 'oak', 'hazel', 'bush3', 'bush1'], bark: [0, 0, 0, 1, 2, 3, 3, 4, 5, 5, 5], rad: [.17, .16, .07, .19, .13, .11, .2, .3, .08, 0, 0], bush: [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1],
    scale: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], canopy: [[.034, .055, .018], [.024, .030, .010]], canopyH: 20
  },
  gw: { // Sussex, tarde despejada de julio
    sky: 'sky_fi', el: 46, az: [-.70, -.40], skyGain: 1.25, skyTint: [.90, 1.0, 1.03], ground: [.08, .11, .04], sun: [10.6, 9.6, 7.8], env: 1.32, exposure: .88, grade: [1.03, 1.0, .95],
    fog: [.54, .67, .84], fogSun: [1.05, .86, .60], cloud: .34, fogD: .00022, fogK: .003, fogY: 60, gr: 'g_nu', grass: 'gr_fi', imp: 'nu',
    trees: ['spruce1', 'spruce2', 'spruce3', 'pine1', 'birch1', 'birch2', 'broad', 'oak', 'hazel', 'bush3', 'bush1'], bark: [0, 0, 0, 1, 2, 3, 3, 4, 5, 5, 5], rad: [.17, .16, .07, .19, .13, .11, .2, .3, .08, 0, 0], bush: [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1],
    scale: [1, 1, 1, 1, 1, 1, 1.1, 1.1, 1, 1, 1], canopy: [[.040, .064, .020], [.026, .034, .010]], canopyH: 14
  },
  dr: { // California interior, última hora de la tarde: sierras secas y sol dorado
    sky: 'sky_es', el: 34, az: [.80, .45], skyGain: 1.08, skyTint: [.92, .98, 1.05], ground: [.24, .20, .13], sun: [11.8, 10.0, 7.6], env: 1.3, exposure: .78, grade: [1.04, 1.0, .94],
    fog: [.64, .67, .74], fogSun: [1.3, 1.0, .66], fogD: .00016, fogK: .0016, fogY: 40, gr: 'g_es', grass: 'gr_es', imp: 'es',
    trees: ['aleppo1', 'aleppo2', 'oak', 'olive', 'hazel', 'broad', 'cypress', 'bush1', 'bush2', 'bush3', 'vine'], bark: [1, 1, 4, 4, 5, 3, 5, 5, 5, 5, 5], rad: [.17, .12, .3, .3, .08, .2, .3, 0, 0, 0, .04], bush: [0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0],
    scale: [.62, .66, .55, .6, 1, .9, .5, .9, .85, .8, 1], canopy: [[.070, .070, .034], [.034, .030, .014]], canopyH: 3
  },
  ka: { // afueras de Moscú, tarde despejada de verano
    sky: 'sky_fi', el: 41, az: [-.55, .62], skyGain: 1.25, skyTint: [.88, 1.0, 1.04], ground: [.08, .10, .045], sun: [10.4, 9.3, 7.7], env: 1.32, exposure: .88, grade: [1.03, 1.0, .95],
    fog: [.50, .64, .84], fogSun: [1.05, .86, .60], fogD: .00045, fogK: .004, fogY: 0, cloud: .30, gr: 'g_nu', grass: 'gr_fi', imp: 'nu',
    trees: ['spruce1', 'spruce2', 'spruce3', 'pine1', 'birch1', 'birch2', 'broad', 'oak', 'hazel', 'bush3', 'bush1'], bark: [0, 0, 0, 1, 2, 3, 3, 4, 5, 5, 5], rad: [.17, .16, .07, .19, .13, .11, .2, .3, .08, 0, 0], bush: [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1],
    scale: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], canopy: [[.034, .055, .018], [.024, .030, .010]], canopyH: 20
  }
};
