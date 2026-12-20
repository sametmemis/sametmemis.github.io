/* =====================================================================
 * Decision Hub – example data sets and linguistic scales
 * ===================================================================== */
(function (root) {
  'use strict';

  // Illustrative example of Section 4.3.1
  const GHRM_TOY = { D: [[2, 1, 5], [4, 5, 5], [8, 5, 1]], W: [2, 5, 10], H: [0.4, 0.2, 0.6] };

  // Saaty scale (values offered in the pairwise selects)
  const SAATY = [9, 8, 7, 6, 5, 4, 3, 2, 1, 1 / 2, 1 / 3, 1 / 4, 1 / 5, 1 / 6, 1 / 7, 1 / 8, 1 / 9];
  const SAATY_LABEL = { 1: 'Equal', 3: 'Moderate', 5: 'Strong', 7: 'Very strong', 9: 'Extreme' };

  // TFN counterparts of the Saaty scale for Fuzzy AHP
  function saatyTFN(v) {
    if (v >= 1) {
      const k = Math.round(v);
      if (k === 1) return [1, 1, 1];
      if (k === 9) return [8, 9, 9];
      return [k - 1, k, k + 1];
    }
    const t = saatyTFN(1 / v);
    return [1 / t[2], 1 / t[1], 1 / t[0]];
  }

  // Chen (2000) linguistic scales
  const RATING = { VP: [0, 0, 1], P: [0, 1, 3], MP: [1, 3, 5], F: [3, 5, 7], MG: [5, 7, 9], G: [7, 9, 10], VG: [9, 10, 10] };
  const RATING_NAME = { VP: 'Very poor', P: 'Poor', MP: 'Medium poor', F: 'Fair', MG: 'Medium good', G: 'Good', VG: 'Very good' };
  const WEIGHT = { VL: [0, 0, 0.1], L: [0, 0.1, 0.3], ML: [0.1, 0.3, 0.5], M: [0.3, 0.5, 0.7], MH: [0.5, 0.7, 0.9], H: [0.7, 0.9, 1], VH: [0.9, 1, 1] };
  const WEIGHT_NAME = { VL: 'Very low', L: 'Low', ML: 'Medium low', M: 'Medium', MH: 'Medium high', H: 'High', VH: 'Very high' };

  // Classical examples
  const TOPSIS_EX = {
    alternatives: ['A1', 'A2', 'A3', 'A4'], criteria: ['Cost', 'Quality', 'Delivery', 'Service'],
    X: [[250, 16, 12, 5], [200, 16, 8, 3], [300, 32, 16, 4], [275, 32, 8, 4]],
    w: [0.25, 0.25, 0.25, 0.25], types: ['cost', 'benefit', 'benefit', 'benefit']
  };
  const AHP_EX = { criteria: ['C1', 'C2', 'C3', 'C4'], upper: [[3, 5, 7], [3, 5], [3]] };
  const FTOPSIS_EX = {
    alternatives: ['A1', 'A2', 'A3'], criteria: ['C1', 'C2', 'C3', 'C4', 'C5'],
    R: [['G', 'MG', 'VG', 'G', 'F'], ['VG', 'G', 'MG', 'G', 'MG'], ['MG', 'G', 'G', 'VG', 'G']],
    W: ['H', 'VH', 'VH', 'H', 'M'], types: ['benefit', 'benefit', 'benefit', 'benefit', 'benefit']
  };

  root.DH_DATA = { GHRM_TOY, SAATY, SAATY_LABEL, saatyTFN, RATING, RATING_NAME, WEIGHT, WEIGHT_NAME, TOPSIS_EX, AHP_EX, FTOPSIS_EX };
})(typeof window !== 'undefined' ? window : globalThis);
