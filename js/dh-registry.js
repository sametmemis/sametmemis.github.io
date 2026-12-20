/* =====================================================================
 * Decision Hub – method registry (metadata, input specs, formulas, refs)
 * ===================================================================== */
(function (root) {
  'use strict';
  const SDM = (root.DH_SDM || (typeof require !== 'undefined' ? require('./dh-sdm-engine.js') : null)).SDM;

  // ------------------------------------------------------------------
  // References (APA text + BibTeX)
  // ------------------------------------------------------------------
  const REFS = {
    EM18csj: { text: 'Enginoğlu, S., & Memiş, S. (2018). A configuration of some soft decision-making algorithms via fpfs-matrices. Cumhuriyet Science Journal, 39(4), 871–881.',
      bib: '@article{enginoglu2018configuration,\n  title={A Configuration of Some Soft Decision-Making Algorithms via fpfs-matrices},\n  author={Engino{\\u{g}}lu, Serdar and Memi{\\c{s}}, Samet},\n  journal={Cumhuriyet Science Journal},\n  volume={39},\n  number={4},\n  pages={871--881},\n  year={2018}\n}' },
    EM18icmsa: { text: 'Enginoğlu, S., & Memiş, S. (2018). A review on some soft decision-making methods. In Proceedings of the International Conference on Mathematical Studies and Applications (ICMSA 2018) (pp. 437–442). Karaman, Türkiye.',
      bib: '@inproceedings{enginoglu2018review,\n  title={A Review on Some Soft Decision-Making Methods},\n  author={Engino{\\u{g}}lu, Serdar and Memi{\\c{s}}, Samet},\n  booktitle={International Conference on Mathematical Studies and Applications (ICMSA 2018)},\n  pages={437--442},\n  address={Karaman, T{\\"u}rkiye},\n  year={2018}\n}' },
    EMA18jnt: { text: 'Enginoğlu, S., Memiş, S., & Arslan, B. (2018). Comment (2) on soft set theory and uni-int decision-making [European Journal of Operational Research, (2010) 207, 848–855]. Journal of New Theory, (25), 84–102.',
      bib: '@article{enginoglu2018comment2,\n  title={Comment (2) on Soft Set Theory and uni-int Decision-Making [European Journal of Operational Research, (2010) 207, 848--855]},\n  author={Engino{\\u{g}}lu, Serdar and Memi{\\c{s}}, Samet and Arslan, Burak},\n  journal={Journal of New Theory},\n  number={25},\n  pages={84--102},\n  year={2018}\n}' },
    EM18ijlera: { text: 'Enginoğlu, S., & Memiş, S. (2018). Comment on "Fuzzy soft sets" [The Journal of Fuzzy Mathematics, 9(3), 2001, 589–602]. International Journal of Latest Engineering Research and Applications, 3(9), 1–9.',
      bib: '@article{enginoglu2018commentfss,\n  title={Comment on ``Fuzzy Soft Sets\'\' [The Journal of Fuzzy Mathematics, 9(3), 2001, 589--602]},\n  author={Engino{\\u{g}}lu, Serdar and Memi{\\c{s}}, Samet},\n  journal={International Journal of Latest Engineering Research and Applications},\n  volume={3},\n  number={9},\n  pages={1--9},\n  year={2018}\n}' },
    EMO18jnrs: { text: 'Enginoğlu, S., Memiş, S., & Öngel, T. (2018). Comment on soft set theory and uni-int decision-making [European Journal of Operational Research, (2010) 207, 848–855]. Journal of New Results in Science, 7(3), 28–43.',
      bib: '@article{enginoglu2018commentuniint,\n  title={Comment on Soft Set Theory and uni-int Decision-Making [European Journal of Operational Research, (2010) 207, 848--855]},\n  author={Engino{\\u{g}}lu, Serdar and Memi{\\c{s}}, Samet and {\\"O}ngel, Tutku},\n  journal={Journal of New Results in Science},\n  volume={7},\n  number={3},\n  pages={28--43},\n  year={2018}\n}' },
    EMC19: { text: 'Enginoğlu, S., Memiş, S., & Çağman, N. (2019). A generalisation of fuzzy soft max-min decision-making method and its application to a performance-based value assignment in image denoising. El-Cezerî Journal of Science and Engineering, 6(3), 466–481. https://doi.org/10.31202/ecjse.551487',
      bib: '@article{enginoglu2019generalisation,\n  title={A Generalisation of Fuzzy Soft Max-Min Decision-Making Method and Its Application to a Performance-Based Value Assignment in Image Denoising},\n  author={Engino{\\u{g}}lu, Serdar and Memi{\\c{s}}, Samet and {\\c{C}}a{\\u{g}}man, Naim},\n  journal={El-Cezer{\\^i} Journal of Science and Engineering},\n  volume={6},\n  number={3},\n  pages={466--481},\n  year={2019},\n  doi={10.31202/ecjse.551487}\n}' },
    EMK19: { text: 'Enginoğlu, S., Memiş, S., & Karaaslan, F. (2019). A new approach to group decision-making method based on TOPSIS under fuzzy soft environment. Journal of New Results in Science, 8(2), 42–52.',
      bib: '@article{enginoglu2019topsis,\n  title={A New Approach to Group Decision-Making Method Based on TOPSIS Under Fuzzy Soft Environment},\n  author={Engino{\\u{g}}lu, Serdar and Memi{\\c{s}}, Samet and Karaaslan, Faruk},\n  journal={Journal of New Results in Science},\n  volume={8},\n  number={2},\n  pages={42--52},\n  year={2019}\n}' },
    AE20: { text: 'Aydın, T., & Enginoğlu, S. (2020). Configurations of SDM methods proposed between 1999 and 2012: A follow-up study. In K. Yıldırım (Ed.), 4th International Conference on Mathematics: An Istanbul Meeting for World Mathematicians (pp. 192–211). İstanbul, Türkiye.',
      bib: '@inproceedings{aydin2020configurations,\n  title={Configurations of SDM Methods Proposed between 1999 and 2012: A Follow-Up Study},\n  author={Ayd{\\i}n, Tu{\\u{g}}{\\c{c}}e and Engino{\\u{g}}lu, Serdar},\n  booktitle={4th International Conference on Mathematics: An Istanbul Meeting for World Mathematicians},\n  editor={Y{\\i}ld{\\i}r{\\i}m, K.},\n  pages={192--211},\n  year={2020}\n}' },
    EO20: { text: 'Enginoğlu, S., & Öngel, T. (2020). Configurations of several soft decision-making methods to operate in fuzzy parameterized fuzzy soft matrices space. Eskişehir Technical University Journal of Science and Technology A – Applied Sciences and Engineering, 21(1), 58–71. https://doi.org/10.18038/estubtda.562578',
      bib: '@article{enginoglu2020configurations,\n  title={Configurations of Several Soft Decision-Making Methods to Operate in Fuzzy Parameterized Fuzzy Soft Matrices Space},\n  author={Engino{\\u{g}}lu, Serdar and {\\"O}ngel, Tutku},\n  journal={Eski{\\c{s}}ehir Technical University Journal of Science and Technology A -- Applied Sciences and Engineering},\n  volume={21},\n  number={1},\n  pages={58--71},\n  year={2020},\n  doi={10.18038/estubtda.562578}\n}' },
    EM20: { text: 'Enginoğlu, S., & Memiş, S. (2020). A new approach to the criteria-weighted fuzzy soft max-min decision-making method and its application to a performance-based value assignment problem. Journal of New Results in Science, 9(1), 19–36.',
      bib: '@article{enginoglu2020cwfsmmdm,\n  title={A New Approach to the Criteria-Weighted Fuzzy Soft Max-Min Decision-Making Method and Its Application to a Performance-Based Value Assignment Problem},\n  author={Engino{\\u{g}}lu, Serdar and Memi{\\c{s}}, Samet},\n  journal={Journal of New Results in Science},\n  volume={9},\n  number={1},\n  pages={19--36},\n  year={2020}\n}' },
    EAMA21jnt: { text: 'Enginoğlu, S., Aydın, T., Memiş, S., & Arslan, B. (2021). Operability-oriented configurations of the soft decision-making methods proposed between 2013 and 2016 and their comparisons. Journal of New Theory, (34), 82–114.',
      bib: '@article{enginoglu2021operability,\n  title={Operability-Oriented Configurations of the Soft Decision-Making Methods Proposed between 2013 and 2016 and Their Comparisons},\n  author={Engino{\\u{g}}lu, Serdar and Ayd{\\i}n, Tu{\\u{g}}{\\c{c}}e and Memi{\\c{s}}, Samet and Arslan, Burak},\n  journal={Journal of New Theory},\n  number={34},\n  pages={82--114},\n  year={2021}\n}' },
    EAMA21aotp: { text: 'Enginoğlu, S., Aydın, T., Memiş, S., & Arslan, B. (2021). SDM methods\' configurations (2017–2019) and their application to a performance-based value assignment problem: A follow up study. Annals of Optimization Theory and Practice, 4(1), 41–85.',
      bib: '@article{enginoglu2021sdmconfig,\n  title={{SDM} Methods\' Configurations (2017--2019) and Their Application to a Performance-Based Value Assignment Problem: A Follow Up Study},\n  author={Engino{\\u{g}}lu, Serdar and Ayd{\\i}n, Tu{\\u{g}}{\\c{c}}e and Memi{\\c{s}}, Samet and Arslan, Burak},\n  journal={Annals of Optimization Theory and Practice},\n  volume={4},\n  number={1},\n  pages={41--85},\n  year={2021}\n}' },
    EC20: { text: 'Enginoğlu, S., & Çağman, N. (2020). Fuzzy parameterized fuzzy soft matrices and their application in decision-making. TWMS Journal of Applied and Engineering Mathematics, 10(4), 1105–1115.',
      bib: '@article{enginoglu2020fpfsmatrices,\n  title={Fuzzy Parameterized Fuzzy Soft Matrices and Their Application in Decision-Making},\n  author={Engino{\\u{g}}lu, Serdar and {\\c{C}}a{\\u{g}}man, Naim},\n  journal={TWMS Journal of Applied and Engineering Mathematics},\n  volume={10},\n  number={4},\n  pages={1105--1115},\n  year={2020}\n}' },
    MY26: { text: 'Memiş, S., & Yıldız, R. Ö. (2026). Green human resource management: A hybrid soft decision-making approach. Management Decision. https://doi.org/10.1108/MD-06-2025-1700',
      bib: '@article{memis2026ghrm,\n  title={Green Human Resource Management: A Hybrid Soft Decision-Making Approach},\n  author={Memi{\\c{s}}, Samet and Y{\\i}ld{\\i}z, R. {\\"O}.},\n  journal={Management Decision},\n  year={2026},\n  doi={10.1108/MD-06-2025-1700}\n}' },
    saaty1980: { text: 'Saaty, T. L. (1980). The analytic hierarchy process. McGraw-Hill.',
      bib: '@book{saaty1980analytic,\n  title={The Analytic Hierarchy Process},\n  author={Saaty, Thomas L.},\n  publisher={McGraw-Hill},\n  address={New York},\n  year={1980}\n}' },
    hwang1981: { text: 'Hwang, C.-L., & Yoon, K. (1981). Multiple attribute decision making: Methods and applications. Springer.',
      bib: '@book{hwang1981multiple,\n  title={Multiple Attribute Decision Making: Methods and Applications},\n  author={Hwang, Ching-Lai and Yoon, Kwangsun},\n  publisher={Springer},\n  address={Berlin, Heidelberg},\n  year={1981}\n}' },
    opricovic2004: { text: 'Opricovic, S., & Tzeng, G.-H. (2004). Compromise solution by MCDM methods: A comparative analysis of VIKOR and TOPSIS. European Journal of Operational Research, 156(2), 445–455.',
      bib: '@article{opricovic2004compromise,\n  title={Compromise Solution by {MCDM} Methods: A Comparative Analysis of {VIKOR} and {TOPSIS}},\n  author={Opricovic, Serafim and Tzeng, Gwo-Hshiung},\n  journal={European Journal of Operational Research},\n  volume={156},\n  number={2},\n  pages={445--455},\n  year={2004}\n}' },
    chang1996: { text: 'Chang, D.-Y. (1996). Applications of the extent analysis method on fuzzy AHP. European Journal of Operational Research, 95(3), 649–655.',
      bib: '@article{chang1996applications,\n  title={Applications of the Extent Analysis Method on Fuzzy {AHP}},\n  author={Chang, Da-Yong},\n  journal={European Journal of Operational Research},\n  volume={95},\n  number={3},\n  pages={649--655},\n  year={1996}\n}' },
    chen2000: { text: 'Chen, C.-T. (2000). Extensions of the TOPSIS for group decision-making under fuzzy environment. Fuzzy Sets and Systems, 114(1), 1–9.',
      bib: '@article{chen2000extensions,\n  title={Extensions of the {TOPSIS} for Group Decision-Making under Fuzzy Environment},\n  author={Chen, Chen-Tung},\n  journal={Fuzzy Sets and Systems},\n  volume={114},\n  number={1},\n  pages={1--9},\n  year={2000}\n}' }
  };

  // ------------------------------------------------------------------
  // Common LaTeX fragments
  // ------------------------------------------------------------------
  const WP = 'a_{0j}a_{ij}';
  const DM_MAX = 'dm_i=\\dfrac{s_i}{\\max_k s_k}';
  const DM_NORM = 'dm_i=\\dfrac{s_i-\\min_k s_k}{\\max_k s_k-\\min_k s_k}';
  const DM_SHIFT = 'dm_i=\\dfrac{s_i+|\\min_k s_k|}{\\max_k s_k+|\\min_k s_k|}';
  const CHI = '\\chi';

  // parameter presets
  const P = {
    R: { key: 'R', type: 'idx', of: 'n', label: 'Parameter index set \\(R\\)', def: 'all', help: 'Comma-separated 1-based parameter indices, e.g. 1,3,4 (ranges such as 2-5 are allowed).' },
    Product: { key: 'Product', type: 'select', label: 'Product', options: ['AND', 'OR'], def: 'AND' },
    Product4: { key: 'Product', type: 'select', label: 'Product', options: ['AND', 'OR', 'ANDNOT', 'ORNOT'], def: 'AND' },
    num: (key, label, def, step, help) => ({ key, type: 'number', label, def, step: step || 0.05, help }),
    vecN: (key, label, def, help) => ({ key, type: 'vecN', label, def, help }),
    vecT: (key, label, def, help) => ({ key, type: 'vecT', label, def, help }),
    vecAlt: (key, label, def, help) => ({ key, type: 'vecAlt', label, def, help })
  };

  // ------------------------------------------------------------------
  // Soft decision-making methods
  //   input: single | square | two | three | stack | cell | grid
  // ------------------------------------------------------------------
  const S = [];
  const add = (o) => S.push(Object.assign({ family: 'sdm' }, o));

  // ---- one fpfs-matrix -------------------------------------------------
  add({ key: 'sMBR01', group: 'single', ref: 'EM18ijlera', input: 'single', star: true,
    desc: 'Sign-based simplification of MBR01; produces the same ranking with far fewer operations.',
    tex: [`s_i=\\sum_{k=1}^{m-1}\\sum_{j=1}^{n} a_{0j}\\,\\operatorname{sgn}(a_{ij}-a_{kj})`, DM_SHIFT],
    call: (M) => SDM.sMBR01(M[0]) });
  add({ key: 'MBR01', group: 'single', ref: 'EM18csj', input: 'single',
    desc: 'Comparison-matrix method of Maji, Biswas & Roy (2001), configured via fpfs-matrices.',
    tex: [`b_{ik}=\\sum_{j=1}^{n} a_{0j}\\,${CHI}(a_{ij}\\ge a_{kj})`, 's_i=\\sum_{k} b_{ik}-\\sum_{k} b_{ki}', DM_SHIFT],
    call: (M) => SDM.MBR01(M[0]) });
  add({ key: 'MRB02', group: 'single', ref: 'EM18csj', input: 'single',
    desc: 'Weighted choice value (Maji, Roy & Biswas, 2002) configured via fpfs-matrices.',
    tex: [`s_i=\\sum_{j=1}^{n} ${WP}`, DM_MAX], call: (M) => SDM.MRB02(M[0]) });
  add({ key: 'CCE10', group: 'single', ref: 'EM18csj', input: 'single',
    desc: 'fpfs-aggregation operator of Çağman, Çıtak & Enginoğlu (2010).',
    tex: [`s_i=\\frac{1}{n}\\sum_{j=1}^{n} ${WP}`, DM_MAX], call: (M) => SDM.CCE10(M[0]) });
  add({ key: 'CCE11', group: 'single', ref: 'EM18csj', input: 'single',
    desc: 'Aggregation normalised by the number of parameters with non-zero weight.',
    tex: [`s_i=\\dfrac{\\sum_{j} ${WP}}{\\sum_{j}\\operatorname{sgn}(a_{0j})}`, DM_MAX], call: (M) => SDM.CCE11(M[0]) });
  add({ key: 'YE12', group: 'single', ref: 'EM18icmsa', input: 'single',
    desc: 'Weighted mean of the alternatives’ membership degrees.',
    tex: [`s_i=\\dfrac{\\sum_{j} ${WP}}{\\sum_{j} a_{0j}}`, DM_MAX], call: (M) => SDM.YE12(M[0]) });
  add({ key: 'CEC11', group: 'single', ref: 'EO20', input: 'single',
    desc: 'Parameter weights are re-scaled by the mean column value before aggregation.',
    tex: ['b_j=\\dfrac{a_{0j}}{m-1}\\sum_{k=1}^{m-1}a_{kj}', 's_i=\\frac{1}{n}\\sum_{j} a_{ij}\\,b_j', DM_MAX], call: (M) => SDM.CEC11(M[0]) });
  add({ key: 'PEM', group: 'single', ref: 'EC20', input: 'single', star: true,
    desc: 'Prevalence Effect Method: combines the prevalence of each parameter and of each alternative.',
    tex: ['s_i=\\sum_{j=1}^{n}\\Big(\\tfrac{1}{m-1}\\sum_{k=1}^{m-1}a_{kj}\\Big)\\Big(\\tfrac{1}{n}\\sum_{l=1}^{n}a_{il}\\Big)a_{0j}a_{ij}', DM_MAX],
    call: (M) => SDM.PEM(M[0]) });
  add({ key: 'M11', group: 'single', ref: 'EO20', input: 'single',
    desc: 'Weighted net difference to all other alternatives (no normalised decision value in the reference code).',
    tex: ['s_i=\\sum_{k=1}^{m-1}\\sum_{j=1}^{n}a_{0j}(a_{ij}-a_{kj})', '\\text{optimal: } \\arg\\max_i s_i'], call: (M) => SDM.M11(M[0]) });
  add({ key: 'A15', group: 'single', ref: 'EAMA21jnt', input: 'single',
    desc: 'Eigenvector of the comparison matrix (positive orientation of MATLAB’s null-space vector).',
    tex: [`b_{ik}=\\sum_{j} a_{0j}\\,${CHI}(a_{ij}>a_{kj}),\\; i\\neq k`, 'c_{ik}=b_{ik}\\;(i\\neq k),\\quad c_{kk}=n(m-2)-\\sum_{i}b_{ik}', 'C\\,s=n(m-2)\\,s', DM_NORM],
    call: (M) => SDM.A15(M[0]) });
  add({ key: 'ZZ15', group: 'single', ref: 'EAMA21jnt', input: 'single',
    desc: 'Weights are normalised to sum to one, then MRB02 is applied.',
    tex: ['\\hat a_{0j}=a_{0j}\\big/\\sum_{l}a_{0l}', `s_i=\\sum_{j}\\hat a_{0j}a_{ij}`, DM_MAX], call: (M) => SDM.ZZ15(M[0]) });
  add({ key: 'FJLL10_2m', group: 'single', ref: 'EAMA21aotp', input: 'single',
    desc: 'Mean-threshold binarisation followed by a weighted count.',
    tex: ['L_j=\\frac{1}{m-1}\\sum_{k}a_{kj}', `s_i=\\sum_{j}a_{0j}\\,${CHI}(a_{ij}\\ge L_j)`, DM_NORM], call: (M) => SDM.FJLL10_2m(M[0]) });
  add({ key: 'MLQFG19', group: 'single', ref: 'EAMA21aotp', input: 'single',
    desc: 'Weighted count of parameters where the alternative is at least the column mean.',
    tex: ['L_j=\\frac{1}{m-1}\\sum_{k}a_{kj}', `s_i=\\sum_{j}a_{0j}\\,${CHI}(a_{ij}\\ge L_j)`, DM_NORM], call: (M) => SDM.MLQFG19(M[0]) });
  add({ key: 'WQ19', group: 'single', ref: 'EAMA21aotp', input: 'single',
    desc: 'Inclusion degree plus max–min matching with the parameter weights.',
    tex: ['\\kappa_{ij}=\\begin{cases}1,& a_{ij}\\ge a_{0j}\\\\ a_{ij},&\\text{otherwise}\\end{cases}', 's_i=\\min_j \\kappa_{ij}+\\max_j\\min(a_{0j},a_{ij})', DM_NORM],
    call: (M) => SDM.WQ19(M[0]) });
  add({ key: 'X18', group: 'single', ref: 'EAMA21aotp', input: 'single', minN: 2,
    desc: 'Entropy and variance-based parameter weights combined with Dempster–Shafer evidence fusion.',
    tex: ['b_{ij}=\\dfrac{a_{0j}a_{ij}}{\\sum_k a_{0j}a_{kj}},\\quad d_j\\propto \\exp\\Big(-\\sum_i b_{ij}\\log_2(\\varepsilon+b_{ij})\\Big)', 'x_{ij}=b_{ij}(1-v_j),\\quad s=\\mathrm{Bel}\\big(x_{\\cdot 1}\\oplus\\cdots\\oplus x_{\\cdot n}\\big)', DM_NORM],
    call: (M) => SDM.X18(M[0]) });
  add({ key: 'WHXDD16', group: 'single', ref: 'EAMA21jnt', input: 'single', minN: 2,
    desc: 'Entropy weights and Dempster’s rule of combination over the parameters.',
    tex: ['b_{ij}=\\dfrac{a_{0j}a_{ij}}{a_{0j}\\sum_{k=0}^{m-1}a_{kj}},\\quad c_j=-\\sum_i b_{ij}\\log_2(\\varepsilon+b_{ij})', 'g_{ij}=(1-b_{ij}(1-d_j))\\,f_j,\\quad s=\\mathrm{Bel}\\big(g_{\\cdot1}\\oplus\\cdots\\oplus g_{\\cdot n}\\big)', DM_NORM],
    call: (M) => SDM.WHXDD16(M[0]) });
  add({ key: 'KKT13', group: 'single', ref: 'EM18csj', input: 'square',
    desc: 'Requires m−1 = n (each alternative is paired with one parameter).',
    tex: ['s_i=a_{0i}\\cdot\\frac{1}{n}\\sum_{j=1}^{n}a_{(i-1)j},\\quad i=1,\\dots,n', DM_NORM], call: (M) => SDM.KKT13(M[0]) });

  // ---- one fpfs-matrix + parameters ---------------------------------
  add({ key: 'MS10', group: 'singleP', ref: 'EO20', input: 'single', params: [P.R],
    tex: [`s_i=\\sum_{j\\in R}${WP}`, DM_NORM], desc: 'Weighted sum over a decision-maker’s parameter set R.', call: (M, p) => SDM.MS10(M[0], p.R) });
  add({ key: 'KT18', group: 'singleP', ref: 'EAMA21aotp', input: 'single', params: [P.R],
    tex: [`s_i=\\sum_{j\\in R}${WP}`, DM_NORM], desc: 'Weighted sum over R.', call: (M, p) => SDM.KT18(M[0], p.R) });
  add({ key: 'NRM16', group: 'singleP', ref: 'EAMA21jnt', input: 'single', params: [P.R],
    tex: [`s_i=\\prod_{j\\in R}${WP}`, DM_NORM], desc: 'Weighted product over R.', call: (M, p) => SDM.NRM16(M[0], p.R) });
  add({ key: 'TOD17', group: 'singleP', ref: 'EAMA21aotp', input: 'single', params: [P.R],
    tex: [`s_i=\\prod_{j\\in R}${WP}`, DM_NORM], desc: 'Weighted product over R.', call: (M, p) => SDM.TOD17(M[0], p.R) });
  add({ key: 'KT18_2', group: 'singleP', ref: 'EAMA21aotp', input: 'single', params: [P.R],
    tex: [`s_i=\\prod_{j\\in R}${WP}`, DM_NORM], desc: 'Product variant of KT18.', call: (M, p) => SDM.KT18_2(M[0], p.R) });
  add({ key: 'KM11', group: 'singleP', ref: 'EO20', input: 'single', params: [P.R],
    tex: [`s_i=\\prod_{j=1}^{|R|}${WP}`, DM_NORM], desc: 'As in the reference code, the first |R| parameters are used.', call: (M, p) => SDM.KM11(M[0], p.R) });
  add({ key: 'G17', group: 'singleP', ref: 'EAMA21aotp', input: 'single', params: [P.R],
    tex: [`b_i=\\sum_{j\\in R}${WP},\\quad c_i=\\sum_{j}${WP}`, 's_i=\\begin{cases}c_i,& b_i=\\max_k b_k\\\\ b_i,&\\text{otherwise}\\end{cases}', DM_NORM],
    desc: 'Ties on R are broken by the full parameter set.', call: (M, p) => SDM.G17(M[0], p.R) });
  add({ key: 'FJLL10_2', group: 'singleP', ref: 'EO20', input: 'single', params: [P.vecN('L', 'Thresholds \\(L_j\\)', 0.5)],
    tex: [`\\hat a_{ij}=${CHI}(a_{ij}\\ge L_j)`, `s_i=\\sum_{j}a_{0j}\\hat a_{ij}`, DM_MAX], desc: 'Threshold-based binarisation, then MRB02.', call: (M, p) => SDM.FJLL10_2(M[0], p.L) });
  add({ key: 'ZZ15_2', group: 'singleP', ref: 'EAMA21jnt', input: 'single', params: [P.vecN('L', 'Thresholds \\(L_j\\)', 0.5)],
    tex: [`\\hat a_{ij}=${CHI}(a_{ij}\\ge L_j)`, '\\hat a_{0j}=a_{0j}\\big/\\textstyle\\sum_l a_{0l}', `s_i=\\sum_{j}\\hat a_{0j}\\hat a_{ij}`, DM_MAX], desc: 'Threshold version of ZZ15.', call: (M, p) => SDM.ZZ15_2(M[0], p.L) });
  add({ key: 'CXL13', group: 'singleP', ref: 'EAMA21jnt', input: 'single', params: [P.vecN('os', 'Optimum values \\(o_j\\)', 1)],
    tex: ['d_i=\\sqrt{\\textstyle\\sum_{j}(o_j-a_{0j}a_{ij})^2}', 's_i=\\max_k d_k-d_i', DM_NORM], desc: 'Euclidean distance to an optimum (ideal) vector.', call: (M, p) => SDM.CXL13(M[0], p.os) });
  add({ key: 'LQP17', group: 'singleP', ref: 'EAMA21aotp', input: 'single', params: [P.vecN('w', 'Ideal values \\(w_j\\)', 1)],
    tex: ['\\hat a_{0j}=a_{0j}\\big/\\textstyle\\sum_l a_{0l}', 'c_i=\\sum_{j}\\hat a_{0j}\\,|w_j-a_{ij}|', 's_i=\\max_k c_k-c_i', DM_NORM], desc: 'Weighted Hamming distance to an ideal vector.', call: (M, p) => SDM.LQP17(M[0], p.w) });
  add({ key: 'DC15', group: 'singleP', ref: 'EAMA21jnt', input: 'single', params: [P.num('alpha', 'Weight threshold \\(\\alpha\\)', 0.5)],
    tex: ['R=\\{j: a_{0j}\\ge\\alpha\\}\\;(\\alpha\\leftarrow\\bar a_{0}\\text{ if } R=\\emptyset)', 'b_{i,(j,k)}=\\min(a_{ij},a_{ik}),\\; j,k\\in R', 's_i=\\dfrac{1}{|R|^2}\\sum_{j,k\\in R}b_{0,(j,k)}\\,b_{i,(j,k)}', DM_NORM],
    desc: 'Pairwise “and”-combinations of the important parameters.', call: (M, p) => SDM.DC15(M[0], p.alpha) });
  add({ key: 'LL18', group: 'singleP', ref: 'EAMA21aotp', input: 'single', params: [P.num('L', 'Mixing coefficient \\(\\lambda\\)', 0.5)],
    tex: ['v_j=\\lambda a_{0j}+(1-\\lambda)h_j\\quad(h_j:\\text{ entropy-based objective weight})', 'x_{ij}=v_ja_{ij},\\quad s_i=\\dfrac{d_i^-}{d_i^++d_i^-}', DM_NORM],
    desc: 'Subjective/objective weight mix with a TOPSIS-type closeness.', call: (M, p) => SDM.LL18(M[0], p.L) });
  add({ key: 'WQ14', group: 'singleP', ref: 'EAMA21jnt', input: 'single', minN: 2, params: [P.num('kappa', 'Mixing coefficient \\(\\kappa\\)', 0.5)],
    tex: ['w_j=\\kappa\\,a_{0j}+(1-\\kappa)\\,\\beta_j\\quad(\\beta_j:\\text{ cluster-based significance of } x_j)', 's_i=\\sum_{j}w_ja_{ij}', DM_MAX],
    desc: 'Parameter significance from fuzzy clustering, mixed with the given weights.', call: (M, p) => SDM.WQ14(M[0], p.kappa) });
  add({ key: 'XHL15', group: 'singleP', ref: 'EAMA21jnt', input: 'single', minN: 2, params: [P.num('alpha', 'Distinguishing coefficient \\(\\alpha\\)', 0.5), P.num('q', 'Exponent \\(q\\)', 1, 1)],
    tex: ['b_{ij}=(2a_{0j}-1)(2a_{ij}-1)', 'h_{ij}=b_{ij}(1-f_j)\\quad(f_j:\\text{ grey-relational coefficient})', 's_i=h_{i1}\\oplus h_{i2}\\oplus\\cdots\\oplus h_{in},\\quad x\\oplus y=\\dfrac{x+y}{1+xy}', DM_NORM],
    desc: 'Grey relational analysis with Einstein-sum aggregation.', call: (M, p) => SDM.XHL15(M[0], p.alpha, p.q) });
  add({ key: 'XWL14', group: 'singleP', ref: 'EAMA21jnt', input: 'single', minN: 2, params: [P.num('alpha', 'Distinguishing coefficient \\(\\alpha\\)', 0.5), P.num('q', 'Exponent \\(q\\)', 1, 1)],
    tex: ['f_{ij}=\\dfrac{a_{0j}a_{ij}}{\\sum_k a_{0j}a_{kj}},\\quad g_{ij}=f_{ij}(1-e_j)', 's=\\mathrm{Bel}\\big(g_{\\cdot1}\\oplus\\cdots\\oplus g_{\\cdot n}\\big)', DM_NORM],
    desc: 'Grey relational weights with Dempster–Shafer fusion.', call: (M, p) => SDM.XWL14(M[0], p.alpha, p.q) });
  add({ key: 'YHX14', group: 'singleP', ref: 'EAMA21jnt', input: 'single', params: [P.num('l1', '\\(\\lambda_1\\)', 0.5), P.num('l2', '\\(\\lambda_2\\)', 0.5)],
    tex: ['s_i=\\lambda_2 f_i+(1-\\lambda_2)g_i', 'f_i,\\,g_i:\\text{ grey-relational coefficients of the choice value and the divergence}', DM_NORM],
    desc: 'Combines choice values and a Jensen–Shannon-type divergence.', call: (M, p) => SDM.YHX14(M[0], p.l1, p.l2) });
  add({ key: 'ZZ19', group: 'singleP', ref: 'EAMA21aotp', input: 'single', params: [P.num('lambda', 'Threshold \\(\\lambda\\)', 0.5), P.vecAlt('gamma', 'Initial preferences \\(\\gamma_i\\)', 0.5)],
    tex: ['s_i=\\gamma_i+\\min_k\\max\\{1-b_{ki},1-c_{ki},\\gamma_k\\}+\\max_k\\min\\{b_{ki},c_{ki},\\gamma_k\\}'], desc: 'λ-level comparison with initial preferences γ.', call: (M, p) => SDM.ZZ19(M[0], p.lambda, p.gamma) });
  add({ key: 'A19', group: 'singleP', ref: 'EAMA21aotp', input: 'single', params: [P.R, P.vecN('w', 'Thresholds \\(w_j\\)', 0), P.num('L1', '\\(L_1\\)', 0), P.num('L2', '\\(L_2\\)', 0), P.num('L3', '\\(L_3\\)', 1), P.num('L4', '\\(L_4\\)', 0), P.num('L5', '\\(L_5\\)', 1)],
    tex: ['c_{ij}=a_{ij}\\,e^{(L_1a_{ij}^3+L_2a_{ij}^2+L_3a_{ij}+L_4)^{L_5}}\\,\\chi(a_{ij}\\ge w_j)', 's_i=\\sum_{j\\in R}c_{0j}c_{ij}', DM_NORM],
    desc: 'Polynomial-exponential transformation followed by MS10.', call: (M, p) => SDM.A19(M[0], p.R, p.w, p.L1, p.L2, p.L3, p.L4, p.L5) });

  // ---- two fpfs-matrices ------------------------------------------------
  const T2 = 'Two fpfs-matrices \\([a_{ij}]\\) and \\([b_{ik}]\\) over the same alternatives.';
  const IA = 'I_a=\\{j: a_{0j}\\neq0\\},\\; I_b=\\{k: b_{0k}\\neq0\\}';
  const IAp = 'I_a=\\{j:\\exists i,\\; a_{0j}a_{ij}\\neq0\\},\\; I_b=\\{k:\\exists i,\\; b_{0k}b_{ik}\\neq0\\}';
  add({ key: 'EMO18o', group: 'two', ref: 'EMO18jnrs', input: 'two', star: true, desc: 'uni-int “or” decision-making (fast and simple).',
    tex: [IA, 's_i=\\max\\Big\\{\\max_{j\\in I_a}a_{0j}a_{ij},\\ \\min_{k\\in I_b}b_{0k}b_{ik},\\ \\max_{k\\in I_b}b_{0k}b_{ik},\\ \\min_{j\\in I_a}a_{0j}a_{ij}\\Big\\}', DM_NORM],
    call: (M) => SDM.EMO18o(M[0], M[1]) });
  add({ key: 'EMO18a', group: 'two', ref: 'EMO18jnrs', input: 'two', desc: 'uni-int “and” decision-making.',
    tex: [IA, 's_i=\\max\\Big\\{\\min\\big(\\max_{I_a}a_{0j}a_{ij},\\min_{I_b}b_{0k}b_{ik}\\big),\\ \\min\\big(\\max_{I_b}b_{0k}b_{ik},\\min_{I_a}a_{0j}a_{ij}\\big)\\Big\\}', DM_NORM],
    call: (M) => SDM.EMO18a(M[0], M[1]) });
  add({ key: 'EMA18an', group: 'two', ref: 'EMA18jnt', input: 'two', desc: 'uni-int “and-not” decision-making.',
    tex: ['s_i=\\max\\Big\\{\\min\\big(\\max_{I_a}a_{0j}a_{ij},\\min_{I_b^{c}}(1-b_{0k})(1-b_{ik})\\big),\\ \\min\\big(\\max_{I_b}b_{0k}b_{ik},\\min_{I_a^{c}}(1-a_{0j})(1-a_{ij})\\big)\\Big\\}', DM_NORM],
    call: (M) => SDM.EMA18an(M[0], M[1]) });
  add({ key: 'EMA18on', group: 'two', ref: 'EMA18jnt', input: 'two', desc: 'uni-int “or-not” decision-making.',
    tex: ['s_i=\\max\\Big\\{\\max_{I_a}a_{0j}a_{ij},\\ \\min_{I_b^{c}}(1-b_{0k})(1-b_{ik}),\\ \\max_{I_b}b_{0k}b_{ik},\\ \\min_{I_a^{c}}(1-a_{0j})(1-a_{ij})\\Big\\}', DM_NORM],
    call: (M) => SDM.EMA18on(M[0], M[1]) });
  add({ key: 'EMC19a', group: 'two', ref: 'EMC19', input: 'two', desc: 'Generalised fuzzy soft max–min (“and”).',
    tex: [IAp, 's_i=\\min\\Big\\{\\max_{j\\in I_a}a_{0j}a_{ij},\\ \\min_{k\\in I_b}b_{0k}b_{ik}\\Big\\}', DM_NORM], call: (M) => SDM.EMC19a(M[0], M[1]) });
  add({ key: 'EMC19o', group: 'two', ref: 'EMC19', input: 'two', desc: 'Generalised fuzzy soft max–min (“or”).',
    tex: [IAp, 's_i=\\max\\Big\\{\\max_{j\\in I_a}a_{0j}a_{ij},\\ \\min_{k\\in I_b}b_{0k}b_{ik}\\Big\\}', DM_NORM], call: (M) => SDM.EMC19o(M[0], M[1]) });
  const PROD = 'c_{i,(j,k)}=a_{ij}\\ast b_{ik},\\quad \\ast\\in\\{\\wedge,\\vee\\}';
  add({ key: 'CE10', group: 'two', ref: 'EM18csj', input: 'two', params: [P.Product], desc: 'Max–min decision on the and/or-product.',
    tex: [PROD, 's_i=\\max\\Big\\{\\max_{j\\in I_a}\\min_{k\\in I_b}c_{0,(j,k)}c_{i,(j,k)},\\ \\max_{k\\in I_b}\\min_{j\\in I_a}c_{0,(j,k)}c_{i,(j,k)}\\Big\\}', DM_MAX],
    call: (M, p) => SDM.CE10(M[0], M[1], p.Product) });
  add({ key: 'CE12', group: 'two', ref: 'EM18csj', input: 'two', params: [P.Product], desc: 'Max–min on the active blocks of the product.',
    tex: [PROD, 's_i=\\max_{j}\\min_{k\\in I_j}c_{0,(j,k)}c_{i,(j,k)}', DM_NORM], call: (M, p) => SDM.CE12(M[0], M[1], p.Product) });
  add({ key: 'CE12a', group: 'two', ref: 'EAMA21aotp', input: 'two', sameSize: true, desc: 'CE12 with the and-product.',
    tex: ['c_{i,(j,k)}=\\min(a_{ij},b_{ik})', 's_i=\\max_{j}\\min_{k\\in I_j}c_{0,(j,k)}c_{i,(j,k)}', DM_NORM], call: (M) => SDM.CE12a(M[0], M[1]) });
  add({ key: 'ICJ17', group: 'two', ref: 'EO20', input: 'two', params: [P.Product4], desc: 'Min–max on the and/or/and-not/or-not product.',
    tex: ['c_{i,(j,k)}\\in\\{a\\wedge b,\\;a\\vee b,\\;a\\wedge\\neg b,\\;a\\vee\\neg b\\}', 's_i=\\min_{j}\\max_{k\\in I_j}c_{0,(j,k)}c_{i,(j,k)}', DM_NORM], call: (M, p) => SDM.ICJ17(M[0], M[1], p.Product) });
  add({ key: 'VMH16', group: 'two', ref: 'EAMA21jnt', input: 'two', desc: 'Max–max on the averaging product.',
    tex: ['c_{i,(j,k)}=\\tfrac{1}{2}(a_{ij}+b_{ik})', 's_i=\\max_{j}\\max_{k\\in I_j}c_{0,(j,k)}c_{i,(j,k)}', DM_NORM], call: (M) => SDM.VMH16(M[0], M[1]) });
  add({ key: 'AKO18a', group: 'two', ref: 'EAMA21aotp', input: 'two', desc: 'Symmetric max–min on both and-products a∧b and b∧a.',
    tex: ['s_i=\\max\\{e_i,f_i\\},\\quad e_i=\\max_j\\min_{k}(a\\wedge b)_{0}(a\\wedge b)_{i},\\; f_i=\\max_k\\min_{j}(b\\wedge a)_{0}(b\\wedge a)_{i}', DM_NORM], call: (M) => SDM.AKO18a(M[0], M[1]) });
  add({ key: 'AKO18o', group: 'two', ref: 'EAMA21aotp', input: 'two', desc: 'Symmetric max–min on both or-products a∨b and b∨a.',
    tex: ['s_i=\\max\\{e_i,f_i\\},\\quad e_i=\\max_j\\min_{k}(a\\vee b)_{0}(a\\vee b)_{i},\\; f_i=\\max_k\\min_{j}(b\\vee a)_{0}(b\\vee a)_{i}', DM_NORM], call: (M) => SDM.AKO18o(M[0], M[1]) });
  add({ key: 'VR13', group: 'two', ref: 'EM18csj', input: 'two', params: [P.Product], desc: 'Counts the product columns in which the alternative attains the maximum.',
    tex: ['e_{ip}=c_{ip}+\\tfrac12(a_{ij}+b_{ik}),\\; p=(j,k)', `s_i=\\sum_{p}e_{0p}\\,${CHI}\\big(e_{ip}\\ge\\max_{r}e_{rp}\\big)`, DM_NORM], call: (M, p) => SDM.VR13(M[0], M[1], p.Product) });
  add({ key: 'NS11', group: 'two', ref: 'AE20', input: 'two', sameSize: true, desc: 'Score from the union and the union of complements.',
    tex: ['c=\\max(a,b),\\; d=\\max(1-a,1-b)', 's_i=\\sum_{j}(c_{0j}-d_{0j})(c_{ij}-d_{ij})', DM_NORM], call: (M) => SDM.NS11(M[0], M[1]) });
  add({ key: 'HG13', group: 'two', ref: 'EAMA21jnt', input: 'two', sameSize: true, desc: 'Sum of the two choice values with a tie bonus.',
    tex: ['e_i=\\sum_j a_{0j}a_{ij}+\\sum_j b_{0j}b_{ij},\\quad T=\\sum_j(a_{0j}+b_{0j})', 's_i=\\begin{cases}\\frac{1+e_i}{1+T},&e_i=\\max_k e_k\\\\ \\frac{e_i}{T},&\\text{otherwise}\\end{cases}', DM_NORM], call: (M) => SDM.HG13(M[0], M[1]) });
  add({ key: 'K14', group: 'two', ref: 'EAMA21jnt', input: 'two', sameSize: true, desc: 'Product-minus-sum of the two choice values.',
    tex: ['A_i=\\sum_j a_{0j}a_{ij},\\; B_i=\\sum_j b_{0j}b_{ij}', 's_i=A_iB_i-A_i-B_i\\;\\text{ if } \\sum_j\\min(a_{0j}a_{ij},b_{0j}b_{ij})\\neq0,\\ \\text{else } 0', DM_NORM], call: (M) => SDM.K14(M[0], M[1]) });
  add({ key: 'RH17', group: 'two', ref: 'EAMA21aotp', input: 'two', sameSize: true, desc: 'Probabilistic-sum fusion of two column-mean weighted scores.',
    tex: ['e_i=\\frac1n\\sum_j a_{ij}\\Big(\\frac{1}{m-1}\\sum_k a_{0j}a_{kj}\\Big),\\; f_i \\text{ analogously for } b', 's_i=e_i+f_i-e_if_i', DM_NORM], call: (M) => SDM.RH17(M[0], M[1]) });
  add({ key: 'RH18', group: 'two', ref: 'EAMA21aotp', input: 'two', sameSize: true, desc: 'Probabilistic-sum fusion of two CCE11-type scores.',
    tex: ['c_i=\\dfrac{\\sum_j a_{0j}a_{ij}}{\\sum_j\\operatorname{sgn}a_{0j}},\\; d_i=\\dfrac{\\sum_j b_{0j}b_{ij}}{\\sum_j\\operatorname{sgn}b_{0j}}', 's_i=c_i+d_i-c_id_i', DM_NORM], call: (M) => SDM.RH18(M[0], M[1]) });
  add({ key: 'HJ15', group: 'two', ref: 'EAMA21jnt', input: 'two', sameSize: true, params: [P.num('lambda', 'Threshold \\(\\lambda\\)', 0.5)], desc: 'λ-cut of a (applied to both matrices), then CE10 with ∧.',
    tex: [`\\hat a_{ij}=a_{ij}\\,${CHI}(a_{ij}\\ge\\lambda),\\; \\hat b_{ij}=b_{ij}\\,${CHI}(a_{ij}\\ge\\lambda)`, '\\text{CE10}(\\hat a,\\hat b,\\wedge)'], call: (M, p) => SDM.HJ15(M[0], M[1], p.lambda) });
  add({ key: 'ZZ16', group: 'two', ref: 'EM18csj', input: 'two', sameSize: true, params: [P.num('r', 'Threshold \\(r\\)', 0.5)], desc: 'Einstein product of weights, min of degrees, r-cut, then CCE10.',
    tex: ['c_{0j}=\\dfrac{a_{0j}b_{0j}}{2-(a_{0j}+b_{0j}-a_{0j}b_{0j})},\\; c_{ij}=\\min(a_{ij},b_{ij})', `s_i=\\frac1n\\sum_j c_{0j}c_{ij}\\,${CHI}(c_{ij}\\ge r)`, DM_MAX], call: (M, p) => SDM.ZZ16(M[0], M[1], p.r) });
  add({ key: 'ZZ16_2', group: 'two', ref: 'EM18csj', input: 'two', sameSize: true, params: [P.num('r', 'Threshold \\(r\\)', 0.5)], desc: 'Einstein sum of weights, max of degrees, r-cut, then CCE10.',
    tex: ['c_{0j}=\\dfrac{a_{0j}+b_{0j}}{1+a_{0j}b_{0j}},\\; c_{ij}=\\max(a_{ij},b_{ij})', `s_i=\\frac1n\\sum_j c_{0j}c_{ij}\\,${CHI}(c_{ij}\\ge r)`, DM_MAX], call: (M, p) => SDM.ZZ16_2(M[0], M[1], p.r) });
  add({ key: 'ZXZ15', group: 'two', ref: 'EAMA21jnt', input: 'two', sameSize: true, params: [P.num('lambda', 'Threshold \\(\\lambda\\)', 0.5)], desc: 'Quadratic-mean weights, max of degrees, λ-cut, then CCE10.',
    tex: ['c_{0j}=\\sqrt{(a_{0j}^2+b_{0j}^2)/2},\\; c_{ij}=\\max(a_{ij},b_{ij})', `s_i=\\frac1n\\sum_j c_{0j}c_{ij}\\,${CHI}(c_{ij}\\ge\\lambda)`, DM_MAX], call: (M, p) => SDM.ZXZ15(M[0], M[1], p.lambda) });
  add({ key: 'ZXZ15_2', group: 'two', ref: 'EAMA21jnt', input: 'two', sameSize: true, params: [P.num('lambda', 'Threshold \\(\\lambda\\)', 0.5)], desc: 'Quadratic-mean weights, min of degrees, λ-cut, then CCE10.',
    tex: ['c_{0j}=\\sqrt{(a_{0j}^2+b_{0j}^2)/2},\\; c_{ij}=\\min(a_{ij},b_{ij})', `s_i=\\frac1n\\sum_j c_{0j}c_{ij}\\,${CHI}(c_{ij}\\ge\\lambda)`, DM_MAX], call: (M, p) => SDM.ZXZ15_2(M[0], M[1], p.lambda) });
  add({ key: 'CXL13_2', group: 'two', ref: 'EAMA21jnt', input: 'two', sameSize: true, params: [P.vecN('os', 'Optimum values \\(o_j\\)', 1)], desc: 'Average of the two matrices, then CXL13.',
    tex: ['c=\\tfrac12(a+b)', 'd_i=\\sqrt{\\textstyle\\sum_{j}(o_j-c_{0j}c_{ij})^2},\\; s_i=\\max_k d_k-d_i', DM_NORM], call: (M, p) => SDM.CXL13_2(M[0], M[1], p.os) });
  add({ key: 'RH16_3', group: 'two', ref: 'EAMA21jnt', input: 'two', params: [{ key: 'R', type: 'pairs', label: 'Parameter pairs \\((j,k)\\)', def: 'diag', help: 'Pairs j-k separated by commas, e.g. 1-1, 2-3 (j from the first, k from the second matrix).' }],
    desc: 'Selected parameter pairs are and-combined, then MBR01.', tex: ['d_{it}=\\min(a_{i j_t},b_{i k_t}),\\; e_{it}=d_{0t}d_{it}', '\\text{MBR01}(e)'], call: (M, p) => SDM.RH16_3(M[0], M[1], p.R) });
  add({ key: 'X18_2', group: 'two', ref: 'EAMA21aotp', input: 'two', desc: 'X18 on the and-product of two fpfs-matrices.', tex: ['c=a\\wedge b', '\\text{X18}(c)'], call: (M) => SDM.X18_2(M[0], M[1]) });
  add({ key: 'WHXDD16_2', group: 'two', ref: 'EAMA21jnt', input: 'two', desc: 'WHXDD16 on the and-product.', tex: ['c=a\\wedge b', '\\text{WHXDD16}(c)'], call: (M) => SDM.WHXDD16_2(M[0], M[1]) });
  add({ key: 'XHL15_2', group: 'two', ref: 'EAMA21jnt', input: 'two', params: [P.num('alpha', '\\(\\alpha\\)', 0.5), P.num('q', '\\(q\\)', 1, 1)], desc: 'XHL15 on the and-product.', tex: ['c=a\\wedge b', '\\text{XHL15}(c,\\alpha,q)'], call: (M, p) => SDM.XHL15_2(M[0], M[1], p.alpha, p.q) });
  add({ key: 'XWL14_2', group: 'two', ref: 'EAMA21jnt', input: 'two', params: [P.num('alpha', '\\(\\alpha\\)', 0.5), P.num('q', '\\(q\\)', 1, 1)], desc: 'XWL14 on the and-product.', tex: ['c=a\\wedge b', '\\text{XWL14}(c,\\alpha,q)'], call: (M, p) => SDM.XWL14_2(M[0], M[1], p.alpha, p.q) });

  // ---- three fpfs-matrices ----------------------------------------------
  add({ key: 'EM20a', group: 'three', ref: 'EM20', input: 'three', desc: 'Criteria-weighted fuzzy soft max–min (“and”).',
    tex: ['s_i=\\min\\Big\\{\\max_{I_a}a_{0j}a_{ij},\\ \\min_{I_b}b_{0k}b_{ik},\\ \\min_{I_c}c_{0t}c_{it}\\Big\\}', DM_NORM], call: (M) => SDM.EM20a(M[0], M[1], M[2]) });
  add({ key: 'EM20o', group: 'three', ref: 'EM20', input: 'three', desc: 'Criteria-weighted fuzzy soft max–min (“or”).',
    tex: ['s_i=\\max\\Big\\{\\max_{I_a}a_{0j}a_{ij},\\ \\min_{I_b}b_{0k}b_{ik},\\ \\min_{I_c}c_{0t}c_{it}\\Big\\}', DM_NORM], call: (M) => SDM.EM20o(M[0], M[1], M[2]) });
  add({ key: 'RM13', group: 'three', ref: 'EM18csj', input: 'three', sameSize: true, params: [P.Product], desc: 'Max–min over the triple product of three weighted matrices.',
    tex: ['d=(a_0a)\\ast(b_0b),\\; x_{ik}=\\min_{p\\in I_k}d_{ip},\\; e=x\\wedge(c_0c)', 's_i=\\max_t\\min_{r\\in I_t}e_{ir}', DM_NORM], call: (M, p) => SDM.RM13(M[0], M[1], M[2], p.Product) });

  // ---- group decision: t fpfs-matrices of equal size ---------------------
  const AT = 'a^{k}_{ij}\\;(k=1,\\dots,t)';
  add({ key: 'DB12', group: 'stack', ref: 'EM18csj', input: 'stack', desc: 'Mean of the experts’ matrices, then MBR01.', tex: ['\\bar a_{ij}=\\frac1t\\sum_k a^{k}_{ij}', '\\text{MBR01}(\\bar a)'], call: (M) => SDM.DB12(M) });
  add({ key: 'E15', group: 'stack', ref: 'EM18csj', input: 'stack', desc: 'Sum of all experts’ weighted choice values.', tex: ['s_i=\\sum_{k=1}^{t}\\sum_{j=1}^{n}a^{k}_{0j}a^{k}_{ij}', DM_NORM], call: (M) => SDM.E15(M) });
  add({ key: 'RS16', group: 'stack', ref: 'EAMA21jnt', input: 'stack', desc: 'Sum of the experts’ weighted choice values.', tex: ['s_i=\\sum_{k}\\sum_{j}a^{k}_{0j}a^{k}_{ij}', DM_NORM], call: (M) => SDM.RS16(M) });
  add({ key: 'EK15', group: 'stack', ref: 'EM18csj', input: 'stack', desc: 'Group TOPSIS under fuzzy soft environment.',
    tex: ['e_j\\propto\\frac1t\\sum_k\\dfrac{a^{k}_{0j}}{\\sqrt{\\sum_r (a^{r}_{0j})^2}},\\quad g_{ij}=e_j\\,\\bar a_{ij}', 's_i=\\dfrac{d_i^-}{d_i^++d_i^-}', DM_NORM], call: (M) => SDM.EK15(M) });
  add({ key: 'EMK19', group: 'stack', ref: 'EMK19', input: 'stack', star: true, desc: 'A new approach to EK15 (group TOPSIS on the mean fpfs-matrix).',
    tex: ['\\bar a_{ij}=\\frac1t\\sum_k a^{k}_{ij},\\quad c_{ij}=\\bar a_{0j}\\bar a_{ij}', 's_i=\\dfrac{d^-_i}{d^+_i+d^-_i},\\; d^{\\pm}_i=\\big\\|c_{i\\cdot}-c^{\\pm}\\big\\|_2', DM_NORM], call: (M) => SDM.EMK19(M) });
  add({ key: 'EC17', group: 'stack', ref: 'EAMA21aotp', input: 'stack', params: [P.num('alpha', 'Distinguishing coefficient \\(\\alpha\\)', 0.5)], desc: 'Group grey relational analysis.',
    tex: ['g_{ij}=e_j\\bar a_{ij},\\; h^{\\pm}_{ij}=\\dfrac{\\min\\min+\\alpha\\max\\max}{|g^{\\pm}_j-g_{ij}|+\\alpha\\max\\max}', 's_i=1-\\dfrac{\\bar h^-_i}{\\bar h^+_i+\\bar h^-_i}', DM_NORM], call: (M, p) => SDM.EC17(M, p.alpha) });
  add({ key: 'CD12', group: 'stack', ref: 'EM18csj', input: 'stack', params: [P.num('p', 'Power mean exponent \\(p\\)', 1, 1)], desc: 'Power-mean weights, min degrees, then CCE10.',
    tex: ['\\hat a_{0j}=\\Big(\\frac1t\\sum_k (a^{k}_{0j})^p\\Big)^{1/p},\\; \\hat a_{ij}=\\min_k a^{k}_{ij}', '\\text{CCE10}(\\hat a)'], call: (M, p) => SDM.CD12(M, p.p) });
  add({ key: 'CD12_2', group: 'stack', ref: 'EM18csj', input: 'stack', params: [P.num('p', 'Power mean exponent \\(p\\)', 1, 1)], desc: 'Power-mean weights, max degrees, then CCE10.',
    tex: ['\\hat a_{0j}=\\Big(\\frac1t\\sum_k (a^{k}_{0j})^p\\Big)^{1/p},\\; \\hat a_{ij}=\\max_k a^{k}_{ij}', '\\text{CCE10}(\\hat a)'], call: (M, p) => SDM.CD12_2(M, p.p) });
  add({ key: 'MR13', group: 'stack', ref: 'EO20', input: 'stack', desc: 'Minimum t-norm over experts, then CCE10.', tex: ['\\hat a_{ij}=\\min_k a^{k}_{ij}', '\\text{CCE10}(\\hat a)'], call: (M) => SDM.MR13(M) });
  add({ key: 'MR13_2', group: 'stack', ref: 'EO20', input: 'stack', desc: 'Product t-norm over experts, then CCE10.', tex: ['\\hat a_{ij}=\\prod_k a^{k}_{ij}', '\\text{CCE10}(\\hat a)'], call: (M) => SDM.MR13_2(M) });
  add({ key: 'MR13_3', group: 'stack', ref: 'EO20', input: 'stack', desc: 'Łukasiewicz t-norm over experts, then CCE10.', tex: ['\\hat a_{ij}=\\max\\Big(\\sum_k a^{k}_{ij}-t+1,\\,0\\Big)', '\\text{CCE10}(\\hat a)'], call: (M) => SDM.MR13_3(M) });
  add({ key: 'Z14_2', group: 'stack', ref: 'EAMA21jnt', input: 'stack', desc: 'Maximum over experts, then MRB02.', tex: ['\\hat a_{ij}=\\max_k a^{k}_{ij}', '\\text{MRB02}(\\hat a)'], call: (M) => SDM.Z14_2(M) });
  add({ key: 'NKY17', group: 'stack', ref: 'EO20', input: 'stack', params: [P.vecAlt('L', 'Alternative weights \\(L_i\\)', 1)], desc: 'Mean matrix with alternative weights, then MBR01.',
    tex: ['\\hat a_{0j}=\\bar a_{0j},\\; \\hat a_{ij}=L_i\\bar a_{ij}', '\\text{MBR01}(\\hat a)'], call: (M, p) => SDM.NKY17(M, p.L) });
  add({ key: 'SMT16', group: 'stack', ref: 'EAMA21jnt', input: 'stack', desc: 'Sum of the experts’ MBR01 comparison counts.',
    tex: [`s_i=\\sum_{k}\\sum_{r}\\sum_{j}a^{k}_{0j}\\,${CHI}(a^{k}_{ij}\\ge a^{k}_{rj})`, DM_NORM], call: (M) => SDM.SMT16(M) });
  add({ key: 'SM13', group: 'stack', ref: 'EAMA21jnt', input: 'stack', minT: 2, params: [P.vecT('w', 'Expert weights \\(w_k\\)', 'uniform'), P.num('alpha', 'Mixing coefficient \\(\\alpha\\)', 0.5)],
    desc: 'Expert weights from similarity (consensus) mixed with given weights.', tex: ['L_k=\\alpha w_k+(1-\\alpha)e_k\\quad(e_k:\\text{ similarity-based expert weight})', 'f_{ij}=\\sum_k L_ka^{k}_{ij},\\; s_i=1-\\sqrt{\\textstyle\\sum_j b_{0j}(f_{ij}-\\max_r f_{rj})^2}', DM_NORM], call: (M, p) => SDM.SM13(M, p.w, p.alpha) });
  add({ key: 'GLF13', group: 'stack', ref: 'EAMA21jnt', input: 'stack', params: [P.R], desc: 'Min-aggregation over the experts who evaluate each parameter in R.',
    tex: ['c_{ij}=\\min_{k\\in K_j}a^{k}_{ij},\\; j\\in R', 's_i=\\min_{j\\in R}c_{0j}c_{ij}', DM_NORM], call: (M, p) => SDM.GLF13(M, p.R) });
  add({ key: 'AT18', group: 'stack', ref: 'EAMA21aotp', input: 'stack', params: [P.num('lambda', 'Discount \\(\\lambda\\in(0,1)\\)', 0.5)], desc: 'Geometrically discounted aggregation, then graded comparison.',
    tex: ['\\hat a_{ij}=\\frac{1-\\lambda}{\\lambda}\\sum_{k=1}^{t}\\lambda^{k}a^{k}_{ij}', 'd_{ir}=\\sum_j\\hat a_{0j}\\dfrac{(\\hat a_{ij}-\\hat a_{rj})^+}{\\max_l \\hat a_{lj}},\\; s_i=\\sum_r d_{ir}-\\sum_r d_{ri}', DM_SHIFT], call: (M, p) => SDM.AT18(M, p.lambda) });
  add({ key: 'P18', group: 'stack', ref: 'EAMA21aotp', input: 'stack', desc: 'Mean matrix, then CEC11.', tex: ['\\bar a_{ij}=\\frac1t\\sum_k a^{k}_{ij}', '\\text{CEC11}(\\bar a)'], call: (M) => SDM.P18(M) });
  add({ key: 'PS18', group: 'stack', ref: 'EAMA21aotp', input: 'stack', desc: 'Column-normalised weighted mean matrix.',
    tex: ['c_{ij}=\\bar a_{0j}\\bar a_{ij}', 's_i=\\sum_j\\dfrac{c_{ij}}{\\sum_r c_{rj}}', DM_NORM], call: (M) => SDM.PS18(M) });
  add({ key: 'RHF18', group: 'stack', ref: 'EAMA21aotp', input: 'stack', desc: 'Counts positive weighted evaluations across experts.',
    tex: [`s_i=\\sum_k\\sum_j ${CHI}(a^{k}_{0j}a^{k}_{ij}>0)`, DM_NORM], call: (M) => SDM.RHF18(M) });
  add({ key: 'SS19', group: 'stack', ref: 'EAMA21aotp', input: 'stack', desc: 'Max-aggregated matrix; row plus column sums of the comparison matrix.',
    tex: [`c_{ir}=\\sum_j\\hat a_{0j}\\,${CHI}(\\hat a_{ij}\\ge\\hat a_{rj}),\\; \\hat a=\\max_k a^{k}`, 's_i=\\sum_r c_{ir}+\\sum_r c_{ri}', DM_NORM], call: (M) => SDM.SS19(M) });
  add({ key: 'SS19_2', group: 'stack', ref: 'EAMA21aotp', input: 'stack', desc: 'Mean matrix, max-normalised columns.', tex: ['s_i=\\sum_j\\dfrac{\\bar a_{0j}}{\\sum_l\\bar a_{0l}}\\cdot\\dfrac{\\bar a_{ij}}{\\max_{r}\\bar a_{rj}}', DM_NORM], call: (M) => SDM.SS19_2(M) });
  add({ key: 'SS19_3', group: 'stack', ref: 'EAMA21aotp', input: 'stack', desc: 'Mean matrix, sum-normalised columns.', tex: ['s_i=\\sum_j\\dfrac{\\bar a_{0j}}{\\sum_l\\bar a_{0l}}\\cdot\\dfrac{\\bar a_{ij}}{\\sum_{r}\\bar a_{rj}}', DM_NORM], call: (M) => SDM.SS19_3(M) });
  add({ key: 'SS19_4', group: 'stack', ref: 'EAMA21aotp', input: 'stack', desc: 'Mean matrix, min–max normalised columns.', tex: ['s_i=\\sum_j\\dfrac{\\bar a_{0j}}{\\sum_l\\bar a_{0l}}\\cdot\\dfrac{\\bar a_{ij}-\\min_r\\bar a_{rj}}{\\max_r\\bar a_{rj}-\\min_r\\bar a_{rj}}', DM_NORM], call: (M) => SDM.SS19_4(M) });
  add({ key: 'SS19_5', group: 'stack', ref: 'EAMA21aotp', input: 'stack', minT: 2, params: [P.vecN('w', 'Parameter weights \\(w_j\\)', 'uniform')], desc: 'Cosine-similarity expert weights.',
    tex: ['d_k\\propto\\frac{1}{t-1}\\sum_{l\\neq k}\\cos(A^k,A^l),\\; e_{ij}=\\sum_k d_ka^{k}_{ij}', 's_i=\\sum_j w_je_{ij}', DM_NORM], call: (M, p) => SDM.SS19_5(M, p.w) });
  add({ key: 'ZCW19', group: 'stack', ref: 'EAMA21aotp', input: 'stack', params: [P.vecT('delta', 'Expert weights \\(\\delta_k\\)', 'uniform'), P.vecT('theta', 'OWA weights \\(\\theta_k\\)', 'uniform')],
    desc: 'Hybrid (weighted + ordered) averaging of the experts’ choice values.', tex: ['c_{ik}=t\\,\\delta_k\\sum_j a^{k}_{0j}a^{k}_{ij},\\quad s_i=\\sum_k\\theta_k\\,c_{i\\sigma(k)}\\;(\\text{descending order})', DM_NORM], call: (M, p) => SDM.ZCW19(M, p.delta, p.theta) });
  add({ key: 'ND18', group: 'stack', ref: 'EAMA21aotp', input: 'stack', desc: 'Ranks the fpfs-matrices (layers) themselves rather than the alternatives.',
    tex: ['s_k=\\sum_j\\dfrac{\\sum_i a^{k}_{0j}a^{k}_{ij}}{(m-1)t},\\quad k=1,\\dots,t', DM_NORM], call: (M) => SDM.ND18(M) });

  // ---- cell: t fpfs-matrices with own parameter sets ---------------------
  add({ key: 'A16', group: 'cell', ref: 'EAMA21jnt', input: 'cell', desc: 'And-product of all matrices, then graded comparison.',
    tex: ['c=a^{1}\\wedge a^{2}\\wedge\\cdots\\wedge a^{t}', 'd_{ir}=\\sum_p c_{0p}\\dfrac{(c_{ip}-c_{rp})^+}{\\max_l c_{lp}},\\; s_i=\\sum_r d_{ir}-\\sum_r d_{ri}', DM_SHIFT], call: (M) => SDM.A16(M) });
  add({ key: 'A19_2', group: 'cell', ref: 'EAMA21aotp', input: 'cell', params: [{ key: 'R', type: 'idx', of: 'prodN', label: 'Product-column set \\(R\\)', def: 'all', help: 'Indices of the product columns (1 … ∏ n_k).' }],
    desc: 'Algebraic product of all matrices, max over R.', tex: ['c=a^{1}\\cdot a^{2}\\cdots a^{t}', 's_i=\\max_{p\\in R}c_{0p}c_{ip}', DM_NORM], call: (M, p) => SDM.A19_2(M, p.R) });
  const RT = { key: 'Rt', type: 'idxPerMatrix', label: 'Cost-type parameters per matrix', def: '', help: 'One index list per matrix (leave empty for none).' };
  const amTex = (tr, ag) => [`b^{k}_{ij}=\\begin{cases}${tr},& j\\in R_k\\\\ a^{k}_{ij},&\\text{otherwise}\\end{cases}`, `c_{ik}=${ag}`, 's_i=\\sum_r d_{ir}-\\sum_r d_{ri}\\quad(\\text{graded comparison on } c)', DM_SHIFT];
  add({ key: 'AM17', group: 'cell', ref: 'EAMA21aotp', input: 'cell', params: [RT], desc: 'Standard complement, arithmetic mean.', tex: amTex('1-a^{k}_{ij}', '\\frac{1}{n_k}\\sum_j b^{k}_{ij}'), call: (M, p) => SDM.AM17(M, p.Rt) });
  add({ key: 'AM17_2', group: 'cell', ref: 'EAMA21aotp', input: 'cell', params: [RT], desc: 'Standard complement, geometric mean.', tex: amTex('1-a^{k}_{ij}', '\\big(\\prod_j b^{k}_{ij}\\big)^{1/n_k}'), call: (M, p) => SDM.AM17_2(M, p.Rt) });
  add({ key: 'AM17_3', group: 'cell', ref: 'EAMA21aotp', input: 'cell', params: [RT, P.num('L', 'Sugeno \\(\\lambda\\)', 1)], desc: 'Sugeno complement, arithmetic mean.', tex: amTex('\\dfrac{1-a^{k}_{ij}}{1+\\lambda a^{k}_{ij}}', '\\frac{1}{n_k}\\sum_j b^{k}_{ij}'), call: (M, p) => SDM.AM17_3(M, p.Rt, p.L) });
  add({ key: 'AM17_4', group: 'cell', ref: 'EAMA21aotp', input: 'cell', params: [RT, P.num('L', 'Sugeno \\(\\lambda\\)', 1)], desc: 'Sugeno complement, geometric mean.', tex: amTex('\\dfrac{1-a^{k}_{ij}}{1+\\lambda a^{k}_{ij}}', '\\big(\\prod_j b^{k}_{ij}\\big)^{1/n_k}'), call: (M, p) => SDM.AM17_4(M, p.Rt, p.L) });
  add({ key: 'AM17_5', group: 'cell', ref: 'EAMA21aotp', input: 'cell', params: [RT, P.num('L', 'Yager \\(w\\)', 2)], desc: 'Yager complement, arithmetic mean.', tex: amTex('\\big(1-(a^{k}_{ij})^{w}\\big)^{1/w}', '\\frac{1}{n_k}\\sum_j b^{k}_{ij}'), call: (M, p) => SDM.AM17_5(M, p.Rt, p.L) });
  add({ key: 'AM17_6', group: 'cell', ref: 'EAMA21aotp', input: 'cell', params: [RT, P.num('L', 'Yager \\(w\\)', 2)], desc: 'Yager complement, geometric mean.', tex: amTex('\\big(1-(a^{k}_{ij})^{w}\\big)^{1/w}', '\\big(\\prod_j b^{k}_{ij}\\big)^{1/n_k}'), call: (M, p) => SDM.AM17_6(M, p.Rt, p.L) });

  // ---- grid: soft sets over multiple universes ---------------------------
  add({ key: 'KAS18aa', group: 'grid', ref: 'EAMA21aotp', input: 'grid', desc: 'Decision over tuples of alternatives drawn from several universes (groups × universes).',
    tex: ['b^{gu}_{ij}=a^{gu}_{0j}a^{gu}_{ij},\\quad c^{g}=\\bigwedge_{u}(b^{gu})^{\\!\\top}', 's_{(i_1,\\dots,i_T)}=\\text{mean of the row of } \\bigwedge_{g}(c^{g})^{\\!\\top}', DM_NORM], call: (M) => SDM.KAS18aa(M) });
  add({ key: 'KAS18aa_2', group: 'grid', ref: 'EAMA21aotp', input: 'grid', fixedGroups: 2, desc: 'Two-group variant with a max–min decision on both and-products.',
    tex: ['e=(c^{1})^{\\!\\top},\\; f=(c^{2})^{\\!\\top}', 's_{(i_1,\\dots,i_T)}=\\max\\{\\max_j\\min_k (e\\wedge f),\\ \\max_k\\min_j (f\\wedge e)\\}', DM_NORM], call: (M) => SDM.KAS18aa_2(M) });

  // ------------------------------------------------------------------
  // Classical / fuzzy / hybrid methods (UI handled by custom panels)
  // ------------------------------------------------------------------
  const C = [
    { key: 'AHP', family: 'classical', ref: 'saaty1980', name: 'Analytic Hierarchy Process', input: 'pairwise', star: true,
      desc: 'Saaty pairwise comparisons; principal right eigenvector, \\(\\lambda_{\\max}\\), CI and CR.',
      tex: ['A\\,w=\\lambda_{\\max}\\,w,\\quad \\textstyle\\sum_i w_i=1', 'CI=\\dfrac{\\lambda_{\\max}-n}{n-1},\\qquad CR=\\dfrac{CI}{RI_n}\\;\\;(CR\\le 0.10\\text{ acceptable})'] },
    { key: 'TOPSIS', family: 'classical', ref: 'hwang1981', name: 'TOPSIS', input: 'decision', star: true,
      desc: 'Vector normalisation, distances to the positive and negative ideal solutions, relative closeness.',
      tex: ['r_{ij}=\\dfrac{x_{ij}}{\\sqrt{\\sum_{k}x_{kj}^2}},\\quad v_{ij}=w_jr_{ij}', 'A^{+}_j=\\max_i v_{ij}\\;(\\text{benefit}),\\;\\min_i v_{ij}\\;(\\text{cost})', 'C_i=\\dfrac{D_i^-}{D_i^++D_i^-},\\quad D_i^{\\pm}=\\sqrt{\\textstyle\\sum_j(v_{ij}-A^{\\pm}_j)^2}'] },
    { key: 'VIKOR', family: 'classical', ref: 'opricovic2004', name: 'VIKOR', input: 'decision',
      desc: 'Compromise ranking by group utility \\(S\\), individual regret \\(R\\) and index \\(Q\\), with acceptable-advantage and stability checks.',
      tex: ['S_i=\\sum_j w_j\\dfrac{f_j^*-f_{ij}}{f_j^*-f_j^-},\\qquad R_i=\\max_j w_j\\dfrac{f_j^*-f_{ij}}{f_j^*-f_j^-}', 'Q_i=v\\dfrac{S_i-S^*}{S^--S^*}+(1-v)\\dfrac{R_i-R^*}{R^--R^*}', 'C_1:\\;Q(a^{(2)})-Q(a^{(1)})\\ge \\dfrac{1}{m-1}\\qquad C_2:\\;a^{(1)}\\text{ is also best by } S \\text{ or } R'] },
    { key: 'FAHP', family: 'fuzzy', ref: 'chang1996', name: 'Fuzzy AHP (extent analysis)', input: 'fpairwise', star: true,
      desc: 'Chang’s extent analysis with triangular fuzzy numbers \\(\\tilde M=(l,m,u)\\).',
      tex: ['\\tilde S_i=\\sum_{j}\\tilde M_{ij}\\otimes\\Big[\\sum_{k}\\sum_{j}\\tilde M_{kj}\\Big]^{-1}', 'V(\\tilde S_i\\ge\\tilde S_k)=\\begin{cases}1,& m_i\\ge m_k\\\\ 0,& l_k\\ge u_i\\\\ \\dfrac{l_k-u_i}{(m_i-u_i)-(m_k-l_k)},&\\text{otherwise}\\end{cases}', 'd_i=\\min_{k\\neq i}V(\\tilde S_i\\ge\\tilde S_k),\\qquad w_i=\\dfrac{d_i}{\\sum_k d_k}'] },
    { key: 'FTOPSIS', family: 'fuzzy', ref: 'chen2000', name: 'Fuzzy TOPSIS', input: 'fdecision',
      desc: 'Chen’s fuzzy TOPSIS with linguistic ratings and weights (TFNs), FPIS \\((1,1,1)\\) and FNIS \\((0,0,0)\\).',
      tex: ['\\tilde r_{ij}=\\Big(\\tfrac{l_{ij}}{c_j^*},\\tfrac{m_{ij}}{c_j^*},\\tfrac{u_{ij}}{c_j^*}\\Big)\\;(\\text{benefit}),\\quad \\Big(\\tfrac{a_j^-}{u_{ij}},\\tfrac{a_j^-}{m_{ij}},\\tfrac{a_j^-}{l_{ij}}\\Big)\\;(\\text{cost})', '\\tilde v_{ij}=\\tilde r_{ij}\\otimes\\tilde w_j,\\quad d(\\tilde x,\\tilde y)=\\sqrt{\\tfrac13\\big[(l_x-l_y)^2+(m_x-m_y)^2+(u_x-u_y)^2\\big]}', 'CC_i=\\dfrac{d_i^-}{d_i^*+d_i^-}'] },
    { key: 'DELPHI-AHP-PEM', family: 'hybrid', ref: 'MY26', name: 'DELPHI-AHP-PEM', input: 'hybrid', star: true, published: true,
      desc: 'Delphi consensus matrix, AHP-based alternative weights and PEM over fpfs-matrices (Algorithm 1 of the paper).',
      tex: ['b_{ij}=\\begin{cases}\\dfrac{d_{ij}}{\\max([D]^{j})},&\\max([D]^{j})\\neq0\\\\[2pt] 1,&\\text{otherwise}\\end{cases}\\qquad \\hat w_{j}=\\dfrac{w_{j}}{\\max(W)}',
        'F=\\begin{bmatrix}\\hat W\\\\ B\\end{bmatrix},\\qquad pep_j=\\frac{1}{m}\\sum_{k=1}^{m}b_{kj},\\qquad pea_i=a_{i1}',
        's_{i}=\\sum_{j=1}^{n} pep_j\\cdot pea_i\\cdot \\hat w_{j}\\cdot b_{ij},\\qquad dm_i=\\dfrac{s_{i}}{\\max_k s_{k}}'] },
    { key: 'IDOCRIW-SDM', family: 'hybrid', ref: null, name: 'IDOCRIW-SDM', input: 'none', upcoming: true,
      desc: 'Integrated determination of objective criteria weights combined with soft decision-making (under review; will be released after publication).', tex: [] }
  ];

  const GROUPS = {
    single: 'One fpfs-matrix', singleP: 'One fpfs-matrix + parameters', two: 'Two fpfs-matrices', three: 'Three fpfs-matrices',
    stack: 'Group decision: t fpfs-matrices', cell: 't fpfs-matrices with own parameter sets', grid: 'Multiple universes'
  };

  const ALL = {};
  S.forEach(o => { o.name = o.name || o.key; ALL[o.key] = o; });
  C.forEach(o => { ALL[o.key] = o; });

  const api = { REFS, SDM_METHODS: S, OTHER_METHODS: C, GROUPS, ALL };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.DH_REG = api;
})(typeof window !== 'undefined' ? window : globalThis);
