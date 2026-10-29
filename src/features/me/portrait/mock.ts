import { mockMosaicRecords } from '@/features/records/mock';
import type { MosaicRecord } from '@/features/records/types';

import type { PortraitProfile, PortraitTrait } from './types';

/**
 * Prototype portrait. Every string is an i18n key; every cited record is an id
 * that also exists in the shared records feed mock, so "相关记录" previews and
 * `/records/moment/[id]` detail jumps always show the same content.
 */
export const mockPortrait: PortraitProfile = {
  titleKey: 'portrait.title',
  personaLabelKey: 'portrait.persona.label',
  personaNameKey: 'portrait.persona.name',
  impressionKeys: [
    'portrait.persona.tags.thinking',
    'portrait.persona.tags.exploring',
    'portrait.persona.tags.structure',
  ],
  understandingKeys: [
    'portrait.understanding.p1',
    'portrait.understanding.p2',
  ],
  traits: [
    {
      id: 'thinking',
      titleKey: 'portrait.traits.items.thinking.title',
      summaryKey: 'portrait.traits.items.thinking.summary',
      detailKey: 'portrait.traits.items.thinking.detail',
      recordIds: ['record-think-1', 'record-think-2', 'record-think-3'],
    },
    {
      id: 'drive',
      titleKey: 'portrait.traits.items.drive.title',
      summaryKey: 'portrait.traits.items.drive.summary',
      detailKey: 'portrait.traits.items.drive.detail',
      recordIds: [
        'record-growth-1',
        'record-growth-2',
        'record-growth-3',
        'record-4',
      ],
    },
    {
      id: 'behavior',
      titleKey: 'portrait.traits.items.behavior.title',
      summaryKey: 'portrait.traits.items.behavior.summary',
      detailKey: 'portrait.traits.items.behavior.detail',
      recordIds: [
        'record-think-2',
        'record-plan-1',
        'record-plan-2',
        'record-plan-3',
        'record-plan-4',
      ],
    },
    {
      id: 'values',
      titleKey: 'portrait.traits.items.values.title',
      summaryKey: 'portrait.traits.items.values.summary',
      detailKey: 'portrait.traits.items.values.detail',
      // Three life-experience records (running, dinner, sunset) — the "there
      // is more to life than efficiency" side of the trait.
      recordIds: ['record-1', 'record-2', 'record-7'],
    },
  ],
  exploreTitleKey: 'portrait.explore.title',
  exploreQuestionKey: 'portrait.explore.question',
  exploreHintKey: 'portrait.explore.hint',
  exploreCtaKey: 'portrait.explore.cta',
  disclaimerKey: 'portrait.explore.disclaimer',
};

/** Route id → trait; `undefined` for a stale or unknown `/me/portrait/[id]`. */
export function findPortraitTrait(traitId: string): PortraitTrait | undefined {
  return mockPortrait.traits.find((trait) => trait.id === traitId);
}

/**
 * Evidence records of a trait, in citation order.
 *
 * Resolved against the shared feed mock on purpose: the portrait never keeps a
 * second copy of record text, so a preview and the detail page behind it can
 * never drift apart. Ids without a matching record are silently dropped
 * (prototype data may lag behind a regenerated feed), and the surviving rows
 * are ordered newest-first so the evidence reads like a timeline.
 */
export function getTraitRecords(trait: PortraitTrait): MosaicRecord[] {
  return trait.recordIds
    .map((recordId) =>
      mockMosaicRecords.find((record) => record.id === recordId),
    )
    .filter((record): record is MosaicRecord => record !== undefined)
    .sort((a, b) => b.time.getTime() - a.time.getTime());
}
