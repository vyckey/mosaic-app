/**
 * One AI trait ("core feature") of the portrait: a titled claim, the copy that
 * explains it, and the ids of the records the AI cites as evidence.
 *
 * Copy is stored as i18n keys (never raw strings) so the whole feature follows
 * the app-wide "all user-facing text goes through `t()`" rule.
 */
export interface PortraitTrait {
  /** Stable id — also the route param of `/me/portrait/[traitId]` */
  id: string;
  /** i18n key of the trait title, e.g. 思考方式 */
  titleKey: string;
  /** i18n key of the short description shown on the portrait page */
  summaryKey: string;
  /** i18n key of the full description shown on the trait detail page */
  detailKey: string;
  /** Ids of the records cited as evidence, in display order */
  recordIds: string[];
}

/** Root shape of the portrait: hero copy + traits + exploration entry */
export interface PortraitProfile {
  /** i18n key of the page headline (我的画像) */
  titleKey: string;
  /** i18n key of the persona line under the avatar (AI 对你的个人印象) */
  personaLabelKey: string;
  /** i18n key of the persona name (系统探索者) */
  personaNameKey: string;
  /** i18n keys of the keyword chips shown next to the avatar */
  impressionKeys: string[];
  /** i18n keys of the "AI 对你的理解" paragraphs, in order */
  understandingKeys: string[];
  /** Core traits, in display order */
  traits: PortraitTrait[];
  /** i18n keys of the "进一步认识自己" exploration block */
  exploreTitleKey: string;
  exploreQuestionKey: string;
  exploreHintKey: string;
  exploreCtaKey: string;
  /** Fictional-data disclaimer shown at the very bottom of the page */
  disclaimerKey: string;
}
