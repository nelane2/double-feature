// Behind the scenes: the calculator and every measured number, read from models/metrics.json.
import { $, el } from './dom.js';
import * as DB from './store.js';
import { site } from './shared.js';
const { rm, GIFT } = DB,
  VET = 875,
  OPS = 100,
  SIZES = [1000, 2000, 5000, 10000, 25000, 50000],
  BILL = 15000, // sen per ticket for vets and for running costs; an average neutering bill
  WAGE = 2000 / 6; // sen of staff time per listing: 10 minutes at RM 20 an hour
const pct = (v, d = 0) => (Math.max(0, v) * 100).toFixed(d) + '%',
  num = v => Math.round(v).toLocaleString('en-MY'),
  li = (t, b) => el('li', {}, b ? el('b', { textContent: b }) : null, b ? ' ' : null, t),
  stat = ([a, b]) => el('div', {}, el('b', { textContent: a }), el('span', { textContent: b }));
const got = (S, rule, key) => S[rule][key][0],
  less = (S, a, b) => 1 - got(S, a, 'raised') / got(S, b, 'raised');

// ---------- what the trailers could raise ----------
function calc() {
  const share = +$('#cbuy').value / 1000,
    gifts = +$('#cspon').value,
    big = +$('#cbig').value / 100,
    back = +$('#cback').value / 100,
    N = SIZES[+$('#cusers').value],
    V25 = 2500 - OPS - Math.round(2500 * DB.PRICE.fee),
    keep = got(site.metrics.casting.launch['{}'], 'ours_draw', 'raised') / (33 * 365 * 0.014 * 8.75), // our rule casts plain animals too, and they sell less
    whole = v => Math.round(v / 100) * 100,
    money = n => {
      const all = n / (1 - back), // each new trailer brings its own share of new ones
        t = all * share * keep,
        sold = whole(t * ((1 - big) * VET + big * V25)),
        vet = sold + gifts * GIFT,
        ops = whole(t * OPS),
        host = all > 5000 ? 2100 : 0,
        staff = whole(Math.ceil(vet / BILL) * WAGE);
      return { t, sold, vet, ops, host, staff, left: ops - host - staff };
    },
    m = money(N),
    animals = Math.floor(m.vet / BILL);
  $('#cbigo').textContent = pct(big);
  $('#cbacko').textContent = pct(back);
  const need = Math.ceil((Math.max(0, 500000 - gifts * GIFT) / (VET + big * (V25 - VET)) / share / keep) * (1 - back));
  $('#cbuyo').textContent = pct(share, 1);
  $('#cspono').textContent = gifts;
  $('#cuserso').textContent = num(N);
  $('#cout').replaceChildren(
    el('b', { textContent: rm(m.vet) }),
    ...[
      `a month for vet bills: ${rm(m.sold)} from ${num(m.t)} tickets, ${rm(gifts * GIFT)} from opening gifts`,
      `${rm(m.ops)} more to run PetFinder.my. Hosting ${m.host ? 'about ' + rm(m.host) : 'RM 0'}, making the videos RM 0.`,
      `Enough to neuter ${animals} animal${animals === 1 ? '' : 's'} at an average of RM 150.`,
      `To reach RM 5,000 a month at this share of buyers, people must start ${num(Math.round(need / 100) * 100)} trailers.`,
    ].map(t => el('span', { textContent: t })),
    el('span', {
      className: 'fine',
      textContent: `This already counts that our casting rule sells ${pct(1 - keep)} less than showing every animal equally often, as in the simulation at launch size.`,
    }),
  );
  $('#scales').replaceChildren(
    table(
      ['Trailers a month', 'For vet bills', 'To run PetFinder.my', 'Hosting', 'Staff time', 'Left over'],
      [1000, 10000, 50000].map(n => {
        const q = money(n);
        return el(
          'tr',
          {},
          el('th', { scope: 'row', textContent: num(n) }),
          ...[q.vet, q.ops, q.host, q.staff, q.left].map(v => el('td', { className: 'n', textContent: rm(v) })),
        );
      }),
      1,
    ),
  );
}
/** On phones every row turns into a card (style.css); then each number carries its heading (.k). */
function table(heads, rows, right, cls = 'cards') {
  for (const r of rows) [...r.cells].forEach((c, i) => i && c.prepend(el('span', { className: 'k', textContent: heads[i], ariaHidden: 'true' })));
  return el(
    'table',
    { className: cls },
    el('thead', {}, el('tr', {}, ...heads.map((t, i) => el('th', { className: i >= right ? 'n' : '', scope: 'col', textContent: t })))),
    el('tbody', {}, ...rows),
  );
}

// ---------- casting ----------
const RULES = {
  gallery: 'Visitors pick the cutest',
  random: 'Random',
  oldest: 'Oldest bill first',
  risk: 'Highest risk first',
  smallest: 'Smallest bill first',
  ours_norate: 'Our rule without the sales rate',
  ours_draw: 'Our rule',
};
function rules(S) {
  const keys = Object.keys(RULES),
    top = Math.max(...keys.flatMap(k => [got(S, k, 'wait_true'), got(S, k, 'wait_nottrue')])),
    days = x =>
      el('td', { className: 'd' }, el('i', { style: `width:calc((100% - 48px) * ${(x / top).toFixed(3)})` }), el('span', { textContent: num(x) }));
  return table(
    ['Rule', 'Days open, long waiters', 'Days open, everyone else', 'Bills paid', 'Raised for vets'],
    keys.map(k =>
      el(
        'tr',
        { className: k === 'ours_draw' ? 'me' : '' },
        el('th', { scope: 'row', textContent: RULES[k] }),
        days(got(S, k, 'wait_true')),
        days(got(S, k, 'wait_nottrue')),
        el('td', { className: 'n', textContent: num(got(S, k, 'cleared')) }),
        el('td', { className: 'n', textContent: 'RM ' + num(got(S, k, 'raised')) }),
      ),
    ),
    3,
    'cards rules',
  );
}
const err = (S, rival) => {
  const [d, e] = S.diff[rival];
  return `${num(-d)} days less (give or take ${num(2 * e)})`;
};
function casting({ full, launch }) {
  const F = full['{}'],
    L = launch['{}'],
    span = R => ['{"b_appeal": 0.0}', '{"b_appeal": 1.0}'].map(k => pct(less(R[k], 'ours_draw', 'gallery'))).join(' to '),
    day = (S, k, q = 'wait_true') => num(got(S, k, q)),
    closed = (S, k) => pct(got(S, k, 'closed_true')),
    row = (head, cells, cls = '') =>
      el('tr', { className: cls }, el('th', { scope: 'row', textContent: head }), ...cells.map(t => el('td', { className: 'n', textContent: t })));
  $('#rules').replaceChildren(rules(F));
  $('#rules2').replaceChildren(rules(L));
  $('#rules2note').textContent =
    `On the same runs, bills of long waiters stay open ${err(L, 'gallery')} than if visitors pick, and ${err(L, 'smallest')} than with “smallest bill first”.`;
  $('#rulesfull').textContent =
    `On the same runs, bills of long waiters stay open ${err(F, 'gallery')} than if visitors pick, and ${err(F, 'smallest')} than with “smallest bill first”.`;
  $('#looks').replaceChildren(
    table(
      ['Link between plain looks and a long wait', 'Visitors pick the cutest', 'Smallest bill first', 'Our rule'],
      [
        ['Launch', launch],
        ['Busy site', full],
      ].flatMap(([name, R]) =>
        [
          ['none', '{"looks": 0.0}'],
          ['measured', '{}'],
          ['stronger', '{"looks": -0.45}'],
        ].map(([t, k]) => row(`${name}, ${t}`, [day(R[k], 'gallery'), day(R[k], 'smallest'), day(R[k], 'ours_draw')])),
      ),
      1,
      'tight',
    ),
  );
  const open = (k, r) => num(got(launch[k], r, 'wait_cheat')),
    faked = f => [open(`{"fake": ${f}}`, 'watched'), open(`{"fake": ${f}, "low": 0.0}`, 'ours_draw'), open(`{"fake": ${f}}`, 'ours_draw')];
  $('#bots').replaceChildren(
    table(
      ['Fake trailers', 'Most watched first', 'Our rule without its limit', 'Our rule'],
      [
        ['No bot', open('{"fake": 0}', 'watched'), open('{"low": 0.0}', 'ours_draw'), open('{}', 'ours_draw')],
        ...[1, 100, 10000].map(f => [`${num(f)} a day`, ...faked(f)]),
      ].map(([h, ...v]) => el('tr', {}, el('th', { scope: 'row', textContent: h }), ...v.map(x => el('td', { className: 'n', textContent: x })))),
      1,
    ),
  );
  const win = (r, clean, dirty) => got(launch[clean], r, 'wait_cheat') - got(launch[dirty], r, 'wait_cheat');
  $('#botsnote').textContent =
    `With 10,000 fake trailers a day, a cheater’s bill is paid ${num(win('watched', '{"fake": 0}', '{"fake": 10000}'))} days earlier if the most watched animal goes first, and ${num(win('ours_draw', '{}', '{"fake": 10000}'))} days earlier under our rule. For the bot, one trailer a day already wins everything in the first case.`;
  const { looks: K } = site.metrics.appeal,
    low = K.long_by_fifth[0],
    high = K.long_by_fifth[4];
  $('#looksnote').textContent =
    `We scored the first photo of ${num(K.n)} past PetFinder.my listings. In the fifth with the lowest scores, ${pct(low)} of animals were still waiting after 100 days. In the fifth with the highest, ${pct(high)}. The photo may not be the cause: age and health show in it too. With the facts from the form held equal, the link is weaker but still there.`;
  $('#fifths').replaceChildren(
    ...K.long_by_fifth.map((v, i) =>
      el(
        'div',
        {},
        el('div', { textContent: ['Lowest photo scores', 'Second fifth', 'Middle fifth', 'Fourth fifth', 'Highest photo scores'][i] }),
        el('div', { className: 't' }, el('span', { className: 'me' }, el('i', { style: `--v:${v}` }), pct(v))),
      ),
    ),
  );
  const mix = (R, c) => (c === 0 ? R['{}'] : c === 1 ? { ours_draw: R['{}'].gallery } : R[`{"choose": ${c}}`]).ours_draw;
  $('#mix').replaceChildren(
    table(
      ['Visitors who choose the animal', 'Launch: days open', 'Launch: raised', 'Busy site: days open', 'Busy site: raised'],
      [0, 0.25, 0.5, 0.75, 1].map(c => {
        return row(
          pct(c),
          [launch, full].flatMap(R => [num(mix(R, c).wait_true[0]), 'RM ' + num(mix(R, c).raised[0])]),
        );
      }),
      1,
    ),
  );
  $('#rulesnote').replaceChildren(
    li(
      `At launch size it raises ${pct(less(L, 'ours_draw', 'gallery'))} less than letting visitors pick, and ${pct(less(F, 'ours_draw', 'gallery'))} less on a busy site. If looks matter less or more than we assume, the gap is ${span(launch)} at launch and ${span(full)} on a busy site.`,
      'Our rule has a price.',
    ),
    li(
      `Bills of long waiters stay open ${day(L, 'ours_draw')} days on average, against ${day(L, 'gallery')} if visitors pick. By the end of the year ${closed(L, 'ours_draw')} of them are paid, against ${closed(L, 'gallery')}. All together about ${num(got(L, 'ours_draw', 'cleared'))} of ${num(got(L, 'ours_draw', 'arrived'))} bills are paid. If only 0.7% buy, the lead over “smallest bill first” is ${err(launch['{"p0": 0.007}'], 'smallest').replace(' less', '')}.`,
      'At launch size the help is small.',
    ),
    li(
      `It pays about ${num(got(L, 'smallest', 'cleared'))} bills at launch against ${num(got(L, 'ours_draw', 'cleared'))} with ours, and everyone else waits ${day(L, 'smallest', 'wait_nottrue')} days instead of ${day(L, 'ours_draw', 'wait_nottrue')}. Our rule gives that up to help long waiters first. That is a choice, not a proof.`,
      '“Smallest bill first” pays the most bills.',
    ),
    li(
      `At launch size the dearest fifth of bills stay open ${day(L, 'ours_draw', 'wait_big')} days, about as long as if nobody paid anything, and ${day(L, 'gallery', 'wait_big')} if visitors pick. The gift from a shop and the “pays the rest” ticket are meant for these.`,
      'Large bills wait longest.',
    ),
    li(
      `Without it, our rule would raise RM ${num(got(L, 'ours_norisk', 'raised'))} instead of RM ${num(got(L, 'ours_draw', 'raised'))} at launch, but long waiters would stay open ${day(L, 'ours_norisk')} days. Without the sales rate, they would stay open ${day(L, 'ours_norate')} days, almost the same as now. The sales rate mainly brings in money: ${pct(-less(L, 'ours_draw', 'ours_norate'))} more at launch and ${pct(-less(F, 'ours_draw', 'ours_norate'))} more on a busy site. Which model gives the risk hardly matters: with a logistic regression in place of the trees the bills stay open ${day(launch['{"score": "logistic"}'], 'ours_draw')} days, with age alone ${day(launch['{"score": "age"}'], 'ours_draw')}.`,
      'The risk score does the work.',
    ),
    li(
      `Days are counted to the end of the year, also for bills that are still open then. The model picks the right animals only part of the time: of the fifth it calls most at risk, ${pct(site.metrics.wait.top20_rate)} really waited over 100 days.`,
      'How to read the days.',
    ),
  );
}

// ---------- the photo networks ----------
function photo(s, head, faces) {
  const b = s.browser,
    all = num(b.n),
    size = (s.export.kb * 1.024 + head.kb) / 1000;
  $('#petcut').replaceChildren(
    ...[
      [
        pct(b.miou, 1),
        `overlap with hand-drawn outlines on ${num(b.n - b.refused)} photos the network never saw, measured on the finished cut-out in the browser. If the ${b.refused} refused photos count as zero, it is ${pct((b.miou * (b.n - b.refused)) / b.n, 1)}. A plain oval gets ${pct(s.seg.baseline_ellipse)}`,
      ],
      [pct(s.species.acc, 1), 'of cats and dogs told apart'],
      [
        pct(faces.found / faces.photos),
        `of heads found on ${faces.photos} photos kept aside: the centre lies inside the hand-drawn head box. In ${num(faces.frames)} frames of the movies, ${pct(faces.mean)} of the hand-drawn head box was visible on average, and at least 60% in ${pct(faces.over60, 1)} of frames. In the worst frame only ${pct(faces.worst)} was visible`,
      ],
      [
        pct(s.gate.neg_blocked),
        `of ${num(s.gate.n_neg)} pet-free crops refused, and ${b.refused} of ${all} real pets, mostly ones that were tiny in the picture. The crops come from the same photo collection`,
      ],
      [size.toFixed(1) + ' MB', 'to download once, plus a runtime of 15 MB (3.8 MB if the host compresses it)'],
    ].map(stat),
  );
  $('#dup').replaceChildren(
    ...Object.entries(s.dup.recall).map(([k, v]) =>
      el(
        'div',
        {},
        el('div', { textContent: k[0].toUpperCase() + k.slice(1) }),
        el(
          'div',
          { className: 't' },
          ...v.map((x, i) =>
            el(
              'span',
              { className: i ? '' : 'me' },
              el('i', { style: `--v:${x}` }),
              `${pct(x, x < 1 && x > 0.985 ? 1 : 0)} ${i ? 'image hash' : 'ours'}`,
            ),
          ),
        ),
      ),
    ),
  );
  $('#dupnote').textContent =
    `1,200 unseen photos. Both methods were tuned on other photos to raise at most 1 false alarm in 10,000 pairs, and the hash also checks the mirror image. Look-alikes are the hard case: between two different photos of the same breed, ours raises a false alarm in 1 of ${num(1 / s.dup.fpr_same_breed)} pairs, the hash in 1 of ${num(1 / Math.max(s.dup.fpr_hash_same_breed, 1e-9))}. So a match never rejects a listing. It asks a person to look. The network was trained on similar edits, and simple hashes are known to be weak on crops. We tested edited copies of one photo, not new photos of the same animal.`;
}
function appeal(a, l) {
  const t = a.test,
    c = a.choice;
  $('#appeal').replaceChildren(
    ...[
      [
        pct(t.ours.pairs20),
        `of photo pairs put in the right order when their real scores are at least 20 points apart, on ${num(a.n_test)} photos set aside. Guessing gets 50%`,
      ],
      [`${num(t.fifths[0][1])} and ${num(t.fifths[4][1])}`, 'real average score of the photos it rates lowest and highest (a fifth each)'],
      [
        pct(l.species, 1),
        `of cats and dogs told apart on ${num(l.n)} real PetFinder.my listing photos, after refusing ${pct(l.refused, 1)} of them as “no pet”`,
      ],
      ['4 KB', 'more to download, because the network that cuts out the pet does the scoring too'],
    ].map(stat),
  );
  $('#appealnote').textContent =
    `Trained on ${num(a.n)} photos. It is a hint, not a judge: rank correlation is ${t.ours.spearman.toFixed(2)}. If two scores are less than 6 points apart, it is right only ${pct(t.right_close)} of the time, so the site calls that a tie. In ${num(c.listings)} listings with several photos, the photo the rescuer put first beat the others ${pct(c.first_beats_other[0])} of the time, hardly more than chance. Either rescuers rarely pick by looks, or the score is weak at comparing photos of one animal. We cannot tell which without a trial.`;
}
function wait(w) {
  $('#waitnote').textContent =
    `Trained on ${num(w.n)} past PetFinder.my listings, ${pct(w.base_rate)} of which were still waiting after 100 days. It uses only facts about the animal. Photo count, text length and fee are left out, because a lister could change them to jump the line. Ranking score (AUC) ${w.gbm.auc.toFixed(3)}, against ${w.logistic.auc.toFixed(3)} for a simple model with the same facts and ${w.age_only.auc.toFixed(3)} for age alone. It was always tested on rescuers it had never seen (${num(w.rescuers)} in all). Bars: how many really waited in each tenth of listings. Black line: what the model said.`;
  const top = 0.75;
  $('#cal').replaceChildren(
    ...w.calibration.map(([p, y]) =>
      el(
        'div',
        { title: `predicted ${pct(p)}, actual ${pct(y)}` },
        el('i', { style: `height:${(y / top) * 100}%` }),
        el('u', { style: `bottom:${(p / top) * 100}%` }),
        el('em', { textContent: pct(y) }),
      ),
    ),
  );
}

function numbers(w) {
  $('#calt').replaceChildren(
    table(
      ['Tenth of listings', 'The model said', 'Really waited'],
      w.calibration.map(([p, y], i) =>
        el('tr', {}, el('th', { scope: 'row', textContent: String(i + 1) }), ...[p, y].map(v => el('td', { className: 'n', textContent: pct(v) }))),
      ),
      1,
      'tight',
    ),
  );
}
export function how() {
  const m = site.metrics,
    L = m.casting.launch['{}'];
  calc();
  casting(m.casting);
  photo(m.petcut, m.head, m.faces);
  appeal(m.appeal, m.listings);
  wait(m.wait);
  numbers(m.wait);
  $('#brief').replaceChildren(
    li(
      `Simulated first year with 1,000 trailers a month: of the animals that wait long for a home, ${pct(got(L, 'ours_draw', 'closed_true'))} have their bill paid by the end of the year. With the smallest bill first it is ${pct(got(L, 'smallest', 'closed_true'))}, and if visitors picked, ${pct(got(L, 'gallery', 'closed_true'))}. The price: ${pct(less(L, 'ours_draw', 'gallery'))} less money than letting visitors pick.`,
      'A rule casts the rescue, not looks.',
    ),
    li(
      `Two small networks cut out the pet (${pct(m.petcut.browser.miou, 1)} overlap) and find its head. A trailer costs us RM 0 to make.`,
      'The movie is made on the visitor’s device.',
    ),
    li(
      '1,000 trailers a month would bring vets about RM 197: RM 97 from tickets, if 1.4% buy one, and RM 100 if two shops give RM 50. Both are guesses. No real visitor has tried this yet.',
      'It starts small, and we do not know yet if people will buy.',
    ),
  );
}
['#cbuy', '#cspon', '#cusers', '#cbig', '#cback'].forEach(q => {
  $(q).oninput = calc;
});
