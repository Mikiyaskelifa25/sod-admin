// FAQs visibly rendered on the page. The same array feeds the visible
// details/summary markup AND the FAQPage JSON-LD, so the two can never drift.

export interface Faq {
  question: string;
  answer: string;
}

export const faqs: Faq[] = [
  {
    question: "How much sod do I need?",
    answer:
      "Measure the length and width of your lawn in feet and multiply them to get square footage, then add any additional areas you plan to sod. Increase the total by a waste allowance — 5–10% for simple rectangles and up to 15% for irregular shapes — and divide by the square feet covered by one pallet to see how many pallets to order.",
  },
  {
    question: "How many pallets of sod do I need?",
    answer:
      "Divide the area you plan to order — including your waste allowance — by the coverage of one pallet, and round up to the next whole pallet. For a 1,000 sq ft lawn with a 10% waste allowance and 450 sq ft pallets, that works out to 3 pallets.",
  },
  {
    question: "How do I calculate sod in square feet?",
    answer:
      "For a rectangular lawn, multiply length by width: a 40 ft by 25 ft lawn is 1,000 sq ft. For L-shaped or divided yards, break the space into rectangles, calculate each one, and add the results together — or enter the extra pieces in the calculator's additional-area field.",
  },
  {
    question: "How much does sod cost per square foot?",
    answer:
      "Sod is commonly priced by the square foot and varies with grass variety, region, and order size, so this calculator uses an editable default of $0.60 per sq ft. Enter the price quoted by your local sod farm or garden center for the most accurate estimate.",
  },
  {
    question: "How much does professional sod installation cost?",
    answer:
      "This calculator uses an editable default installation rate of $1.30 per sq ft, applied to the ordered area when you choose Professional. Rates vary by region, site access, and how much soil preparation the quote includes, so treat the result as a planning estimate and confirm the details with local contractors.",
  },
  {
    question: "How much extra sod should I order for waste?",
    answer:
      "Plan on 5–10% extra for straightforward rectangular lawns to cover offcuts, damaged pieces, and measurement rounding. Irregular shapes with many curves, islands, or tight corners can need closer to 15%.",
  },
  {
    question: "Does sod pallet coverage vary between suppliers?",
    answer:
      "Yes. Pallets commonly cover roughly 400–700 sq ft depending on the farm, slab or roll size, grass type, and region — which is why coverage is editable in this calculator. Always confirm the per-pallet coverage with your supplier before ordering.",
  },
  {
    question: "Can I use this calculator for an irregularly shaped lawn?",
    answer:
      "Yes, with extra care. Split the lawn into rectangles, use the length and width fields for the largest section, and enter the remaining sections as additional area. For steep slopes or very complex shapes, ask your installer or supplier to measure for you.",
  },
];
