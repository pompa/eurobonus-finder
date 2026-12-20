// Manual domains: Domains we added by hand, keyed by Market and upstream shop slug.
// Two kinds:
// - shops in the Market's shop list that the domain list does not have
//   (`withoutDomainCount` in the `diff.built` log shows new gaps);
// - shops whose listed domain only redirects to the site people shop on
//   (cosstores.com → cos.com). Checked by hand in December 2026.
// Each entry is a host only. A host that the Market's own list gives to a
// different shop wins over an entry here.
import type { Market } from '@schema';

export const manualDomains: Record<Market, Record<string, string[]>> = {
  se: {
    amazon: ['amazon.se'],
    electrolux: ['electrolux.se'],
    'about-you': ['aboutyou.se'],
    'atletbutiken-1': ['atletbutiken.com'],
    babyshop: ['babyshop.com'],
    cos: ['cos.com'],
    'craft-sportswear': ['craftsportswear.com'],
    ebbekids: ['ebbesweden.se'],
    'glas-scandinavia': ['glaseyewear.se'],
    'gosh-copenhagen': ['goshcopenhagen.com'],
    hairlust: ['hairlust.se'],
    'happy-green': ['glimja.com'],
    jlab: ['jlab.com'],
    'lanna-mobler': ['lannamobler.com'],
    'makeup-mekka': ['makeupmekka.se'],
    marshall: ['marshall.com'],
    swemed: ['swemed.com'],
    'under-armour': ['underarmour.se'],
    'vitaminer.nu': ['narokallan.se'],
    yogia: ['soulfactory.se'],
  },
  no: {
    electrolux: ['electrolux.no'],
    sistie: ['sistie.no'],
    albert: ['heialbert.no'],
    babyshop: ['babyshop.com'],
    cos: ['cos.com'],
    dentaworks: ['dentaworks.no'],
    karcher: ['karcher.com'],
    marshall: ['marshall.com'],
  },
  dk: {
    electrolux: ['electrolux.dk'],
    // Saxo Boghandel shares saxo.com with Saxo Premium (upstream maps it to Premium).
    'saxo-boghandel': [],
    babyshop: ['babyshop.com'],
    cos: ['cos.com'],
    'craft-sportswear': ['craftsportswear.com'],
    'gosh-copenhagen': ['gosh.dk'],
    'makeup-mekka': ['makeupmekka.dk'],
    minus: ['redefined-fashion.com'],
    only4kids: ['tigerspringer.dk'],
    outdoorstore: ['armytags.dk'],
    'skorens.dk': ['karlskicks.dk'],
    'sous-vide': ['kitchentech.dk'],
    'under-armour': ['underarmour.dk'],
  },
  fi: {
    'jd-sports-dk': ['jdsports.fi'],
    dentaworks: ['dentaworks.fi'],
    'foamroller.fi': ['compactfit.com'],
    hajuvesi: ['parfym.fi'],
    kledjut: ['kledjut.fi'],
    savanni: ['savanni.se'],
  },
};
