'use strict';
/* Traductions : l'anglais est la langue du code ; le français est choisi si le téléphone est en français. */
(function (root) {
const FR = {};
const fr = /^fr/i.test((root.navigator && root.navigator.language) || '');
root.PFI18N = { t: s => (fr && FR[s]) || s, FR, fr };
})(window);
