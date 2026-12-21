import { useState } from 'react';
import { Button, Inline, Modal, Select, Stack, StatusBadge, Surface, Text } from '@canon';
import { available } from '../data/items';
import type { Item, Substitutes } from '../data/items';
import { FIELDS, OPS } from '../data/rules';
import type { Branch, Condition, Field, Op, SubstituteRule } from '../data/rules';

/**
 * SUBSTITUTION RULE — created and kept per item, from its Substitute Items tab.
 *
 *   one modal: Rule 1…N, each = conditions (location / customer / sales channel) + the substitute to prefer.
 *
 * Applied only when Settings → Substitute Items → Preferences says Automatically.
 */

const uid = () => `${Date.now()}${Math.floor(Math.random() * 1000)}`;
const blankCondition = (): Condition => ({ field: 'customer', op: 'is', value: '' });

export interface SubstitutionRuleEditorProps {
  item: Item;
  items: Item[];
  subs: Substitutes;
  /** The item's existing rule, if it has one. */
  rule?: SubstituteRule;
  onSave: (rule: SubstituteRule) => void;
  onCancel: () => void;
}

export function SubstitutionRuleEditor({ item, items, subs, rule, onSave, onCancel }: SubstitutionRuleEditorProps) {
  const blankBranch = (): Branch => ({ id: uid(), conditions: [blankCondition()], substituteId: '' });
  const [name] = useState(() => rule?.name ?? `${item.name} rule`);
  const [id] = useState(() => rule?.id ?? uid());
  const [branches, setBranches] = useState<Branch[]>(() => (rule?.branches.length ? structuredClone(rule.branches) : [blankBranch()]));
  const [tried, setTried] = useState(false);
  const options = (subs[item.id] ?? []).map((sid) => items.find((i) => i.id === sid)).filter((i): i is Item => Boolean(i));

  const patchBranch = (bid: string, p: Partial<Branch>) => setBranches((bs) => bs.map((b) => (b.id === bid ? { ...b, ...p } : b)));
  const patchCond = (bid: string, i: number, p: Partial<Condition>) =>
    setBranches((bs) => bs.map((b) => (b.id === bid ? { ...b, conditions: b.conditions.map((c, k) => (k === i ? { ...c, ...p } : c)) } : b)));
  const complete = (b: Branch) => b.substituteId !== '' && b.conditions.every((c) => c.value);
  const save = () => {
    setTried(true);
    if (branches.every(complete)) onSave({ id, name, itemId: item.id, branches });
  };

  return (
    <Modal
      open
      title={rule ? 'Edit Substitution Rule' : 'Substitution Rule'}
      width="xl"
      onRequestClose={onCancel}
      primaryAction={{ label: 'Save', onSelect: save }}
      secondaryAction={{ label: 'Cancel', onSelect: onCancel }}
    >
      <Stack gap={6}>
        <Stack gap={1}>
          <Text weight="semibold">{item.name}</Text>
          <Text size="body-sm" tone="secondary">
            Choose which substitute to use based on the order&apos;s location, customer or sales channel. Rules are checked top to bottom; the first rule that matches, and whose substitute has enough stock, is used ahead of the priority order. Applied only when substitutes are set to apply automatically.
          </Text>
        </Stack>

        {branches.map((b, n) => (
          <Surface key={b.id} tone="sunken" pad={8} radius="card" border="default">
            <Stack gap={6}>
              <Inline gap={4} align="center" justify="between">
                <StatusBadge status="success" emphasis="solid">{`Rule ${n + 1}`}</StatusBadge>
                {branches.length > 1 && (
                  <Button emphasis="secondary" size="sm" icon="delete" label="Delete rule" onClick={() => setBranches((bs) => bs.filter((x) => x.id !== b.id))} />
                )}
              </Inline>

              <Stack gap={3}>
                <Text size="overline" tone="secondary">When</Text>
                {b.conditions.map((c, i) => (
                  <Stack key={i} gap={2}>
                    {i > 0 && <Text size="overline" tone="secondary">And</Text>}
                    <Inline gap={3} align="center">
                      <Select
                        className="flex-1 min-w-0" ariaLabel="Field" value={c.field}
                        options={FIELDS.map((f) => ({ value: f.value, label: f.label }))}
                        onChange={(v) => patchCond(b.id, i, { field: v as Field, value: '' })}
                      />
                      <Select className="w-picker-filter flex-none" ariaLabel="Condition" value={c.op} options={OPS} onChange={(v) => patchCond(b.id, i, { op: v as Op })} />
                      <Select
                        className="flex-1 min-w-0" ariaLabel="Value" placeholder="Select" value={c.value} error={tried && !c.value}
                        options={(FIELDS.find((f) => f.value === c.field)?.values ?? []).map((v) => ({ value: v, label: v }))}
                        onChange={(v) => patchCond(b.id, i, { value: v })}
                      />
                      {b.conditions.length > 1 && (
                        <Button emphasis="secondary" size="sm" icon="delete" label="Remove condition" onClick={() => patchBranch(b.id, { conditions: b.conditions.filter((_, k) => k !== i) })} />
                      )}
                    </Inline>
                  </Stack>
                ))}
                <Inline>
                  <Button emphasis="secondary" size="sm" icon="plus" onClick={() => patchBranch(b.id, { conditions: [...b.conditions, blankCondition()] })}>Add condition</Button>
                </Inline>
              </Stack>

              <Stack gap={2}>
                <Text size="overline" tone="secondary">Substitute with</Text>
                <Select
                  ariaLabel="Substitute item" placeholder="Select a substitute item" value={b.substituteId} error={tried && !b.substituteId}
                  options={options.map((i) => ({ value: i.id, label: `${i.name} · ${Math.max(0, available(i))} available` }))}
                  onChange={(v) => patchBranch(b.id, { substituteId: v })}
                />
              </Stack>
            </Stack>
          </Surface>
        ))}

        <Inline>
          <Button emphasis="secondary" icon="plus-circle" onClick={() => setBranches((bs) => [...bs, blankBranch()])}>Add Rule</Button>
        </Inline>
      </Stack>
    </Modal>
  );
}
