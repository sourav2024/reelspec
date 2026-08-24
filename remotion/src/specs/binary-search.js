/**
 * Binary Search — Remotion spec.
 *
 * Times are in SECONDS here for authoring comfort; `Root.jsx` converts them to
 * frames. Fields persist until a later step changes them, so each step only
 * declares what actually changes.
 */
const FPS = 30;
const s = (sec) => Math.round(sec * FPS);

const ALL_ACTIVE = '(i,n)=>"active"';
const MID_4      = '(i,n)=> i===4 ? "active mid" : "active"';
const LEFT_GONE  = '(i,n)=> i<=4 ? "eliminated" : "active"';
const MID_6      = '(i,n)=> i<=4 ? "eliminated" : (i===6 ? "active mid" : "active")';
const FOUND_6    = '(i,n)=> i<=4 ? "eliminated" : (i===6 ? "active found" : "active")';

export default {
  slug: 'binary-search',
  title: 'BINARY SEARCH',
  subtitle: 'Repeatedly halves a sorted range, discarding the side that cannot contain the target.',
  complexity: { time: 'O(log n)', space: 'O(1)' },
  array: [10, 20, 30, 40, 50, 60, 70, 80, 90],
  markerLabels: { low: 'LOW', high: 'HIGH' },

  // ---- publishing metadata ----
  category: 'dsa',            // dsa | backend | frontend | systemdesign
  language: 'cpp',
  hashtags: ['binarysearch', 'searchalgorithm', 'timecomplexity', 'bigo'],
  caption: {
    hook: 'Binary Search finds 70 in a 9-element array in just 2 steps. Linear search needs 7. 🔍',
    body: `Every comparison throws away HALF the remaining candidates.

That's why 1,000,000 sorted items take at most 20 steps — not 1,000,000.

The catch: the array MUST be sorted. That's the price of admission.`,
    keyPoints: [
      'mid = low + (high - low) / 2  — avoids integer overflow',
      'a[mid] < target → search right, else search left',
      'Halving the range is what makes it O(log n)',
    ],
    question: 'What should I animate next — Merge Sort, LRU Cache, or Rate Limiter? 👇',
    cta: 'Save this for your next interview prep 🔖  Follow for daily CS breakdowns.',
  },

  duration: 40,
  payoffAt: 30,
  finaleAt: 36,
  codeFont: 31,

  // First 2 seconds decide the scroll. Name the subject immediately, then the
  // promise — no mystery card, and the stage is already visible behind it.
  hookLead: true,
  // The title card is already on screen behind the scrim, so the hook must not
  // repeat it — lead with the PROMISE instead.
  hooks: [
    { at: 0.10, out: 1.30, html: '9 numbers.<br>Find <span style="color:#A3E635">70</span>.', top: 760, size: 124 },
    { at: 1.40, out: 2.30, html: 'Most people check <span style="color:#F43F5E">7</span>.', top: 800, size: 104 },
    { at: 2.40, out: 3.15, html: 'This takes <span style="color:#A78BFA">2</span>.', top: 800, size: 128 },
  ],

  code: [
    'int binarySearch(vector<int>& a, int target) {',
    '    int low = 0, high = a.size() - 1;',
    '    while (low <= high) {',
    '        int mid = low + (high - low) / 2;',
    '        if (a[mid] == target) return mid;',
    '        if (a[mid] < target) low = mid + 1;',
    '        else high = mid - 1;',
    '    }',
    '    return -1;',
    '}',
  ],

  steps: [
    { frame: s(0.0),  blocks: ALL_ACTIVE, low: 0, high: 8, cursor: null, line: -1 },
    { frame: s(3.6),  line: 1 },
    { frame: s(5.4),  expr: 'low = <span style="color:#6B5A85">0</span> &nbsp; high = <span style="color:#6B5A85">8</span> &nbsp; target = <span style="color:#A3E635">70</span>' },
    { frame: s(6.6),  line: 2 },
    { frame: s(7.2),  line: 3, cursor: 4 },
    { frame: s(7.9),  blocks: MID_4, expr: 'mid = (0 + 8) / 2 = <span style="color:#FB7185">4</span>' },
    { frame: s(9.1),  line: 4, expr: 'a[<span style="color:#FB7185">4</span>] == 70 ? &nbsp; <span style="color:#6B5A85">50 &ne; 70</span>' },
    { frame: s(10.3), line: 5, expr: 'a[<span style="color:#FB7185">4</span>] &lt; target &nbsp; <span style="color:#FB7185">50 &lt; 70</span>' },
    { frame: s(11.2), shout: 'GO RIGHT &rarr;', shoutKind: 'violet' },
    { frame: s(12.2), blocks: LEFT_GONE, low: 5, expr: 'low = mid + 1 = <span style="color:#A3E635">5</span>' },
    { frame: s(13.6), shout: '' },
    { frame: s(14.2), line: 2 },
    { frame: s(14.8), line: 3, cursor: 6, blocks: MID_6, expr: 'mid = (5 + 8) / 2 = <span style="color:#FB7185">6</span>' },
    { frame: s(16.2), line: 4, expr: 'a[<span style="color:#FB7185">6</span>] == 70 ?' },
    { frame: s(17.3), blocks: FOUND_6, beamFound: true, expr: '<span style="color:#A3E635">70 == 70</span>', shout: 'FOUND! 🎯', shoutKind: 'green' },
    { frame: s(18.4), expr: '<span style="color:#A3E635">return 6</span>' },
    { frame: s(21.2), shout: '' },
    { frame: s(21.9), line: -1, expr: '<span style="color:#6B5A85">9 elements &rarr; found in</span> <span style="color:#A3E635">2 steps</span>' },
    { frame: s(22.7), shout: '2 STEPS.', shoutKind: 'green' },

    // recap: replay the halving quickly
    { frame: s(24.1), blocks: ALL_ACTIVE, low: 0, high: 8, cursor: 4, beamFound: false, shout: '', expr: '<span style="color:#6B5A85">9 candidates</span>' },
    { frame: s(25.3), blocks: MID_4, expr: 'mid = <span style="color:#FB7185">4</span> &nbsp;&rarr;&nbsp; 50 &lt; 70' },
    { frame: s(26.5), blocks: LEFT_GONE, low: 5, expr: '<span style="color:#6B5A85">4 candidates</span> &nbsp;<span style="color:#A3E635">(-5)</span>' },
    { frame: s(27.7), cursor: 6, blocks: FOUND_6, beamFound: true, expr: '<span style="color:#A3E635">found at index 6</span>' },
  ],

  finale: {
    emoji: '🔍',
    payoffHead: 'BINARY SEARCH',
    payoffRows: [
      '[10 20 30 40 50] <span style="color:#F43F5E">&#10007;</span>',
      '[60 70 80 90]',
      '[70] 🎯',
    ],
    tagline: 'Half the search space. Every step.',
    formula: 'SORTED ARRAY + O(log n)',
    cta: 'Save this for your next <span style="color:#A78BFA">DSA</span> revision.',
  },
};
