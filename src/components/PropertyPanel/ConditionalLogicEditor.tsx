/**
 * ConditionalLogicEditor — visual rule builder for field conditions.
 *
 * Allows users to create rules like:
 *   IF maritalStatus EQ "Married" THEN SET_VISIBLE spouseDetails = true
 *
 * Supports AND/OR grouping, 11 operators, 6 action types.
 */

import { useState } from 'react';
import { useFormStore } from '../../store/formStore';
import type {
  FieldRule, RuleCondition, RuleAction,
  ConditionOperator, RuleActionType,
} from '../../types/form';
import { CONDITION_OPERATORS } from '../../engine/conditionEngine';
import { Plus, Trash2, ChevronDown, ChevronUp, Zap } from 'lucide-react';

const ALL_ACTION_TYPES: { value: RuleActionType; label: string }[] = [
  { value: 'SET_VISIBLE', label: 'Show / Hide' },
  { value: 'SET_REQUIRED', label: 'Make Required / Optional' },
  { value: 'SET_DISABLED', label: 'Enable / Disable' },
  { value: 'SET_READONLY', label: 'Read-only / Editable' },
  { value: 'SET_VALUE', label: 'Set Value' },
  { value: 'CLEAR_VALUE', label: 'Clear Value' },
];

const VISIBILITY_ONLY_ACTION_TYPES: { value: RuleActionType; label: string }[] = [
  { value: 'SET_VISIBLE', label: 'Show / Hide' },
];

interface Props {
  tabId: string;
  /** What type of entity this editor targets */
  targetType: 'field' | 'section' | 'action';
  /** The id of the targeted field / section / action */
  targetId: string;
}

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

export function ConditionalLogicEditor({ tabId, targetType, targetId }: Props) {
  const { tabs, addRule, updateRule, removeRule, getAllFields } = useFormStore();
  const tab = tabs.find((t) => t.id === tabId);
  const rules = tab?.rules.filter((r) => {
    if (targetType === 'section') return r.targetSectionId === targetId;
    if (targetType === 'action') return r.targetActionId === targetId;
    return r.targetFieldId === targetId && !r.targetSectionId && !r.targetActionId;
  }) ?? [];
  const allFields = getAllFields();
  const actionTypes = targetType === 'field' ? ALL_ACTION_TYPES : VISIBILITY_ONLY_ACTION_TYPES;

  const [expandedId, setExpandedId] = useState<string | null>(null);

  const handleAddRule = () => {
    const target =
      targetType === 'section' ? { targetSectionId: targetId } :
        targetType === 'action' ? { targetActionId: targetId } :
          { targetFieldId: targetId };
    addRule(tabId, {
      ...target,
      name: `Rule ${rules.length + 1}`,
      priority: 100,
      conditions: [
        { id: generateId(), groupNo: 1, leftField: '', operator: 'EQ' as ConditionOperator, rightValue: '' },
      ],
      actions: [
        { id: generateId(), actionType: 'SET_VISIBLE' as RuleActionType, actionValue: true },
      ],
    });
  };

  const handleAddCondition = (rule: FieldRule) => {
    const maxGroup = rule.conditions.reduce((m, c) => Math.max(m, c.groupNo), 0);
    updateRule(tabId, rule.id, {
      conditions: [
        ...rule.conditions,
        { id: generateId(), groupNo: maxGroup, leftField: '', operator: 'EQ' as ConditionOperator, rightValue: '' },
      ],
    });
  };

  const handleAddOrGroup = (rule: FieldRule) => {
    const maxGroup = rule.conditions.reduce((m, c) => Math.max(m, c.groupNo), 0);
    updateRule(tabId, rule.id, {
      conditions: [
        ...rule.conditions,
        { id: generateId(), groupNo: maxGroup + 1, leftField: '', operator: 'EQ' as ConditionOperator, rightValue: '' },
      ],
    });
  };

  const handleUpdateCondition = (rule: FieldRule, condId: string, updates: Partial<RuleCondition>) => {
    updateRule(tabId, rule.id, {
      conditions: rule.conditions.map((c) => (c.id === condId ? { ...c, ...updates } : c)),
    });
  };

  const handleRemoveCondition = (rule: FieldRule, condId: string) => {
    updateRule(tabId, rule.id, {
      conditions: rule.conditions.filter((c) => c.id !== condId),
    });
  };

  const handleAddAction = (rule: FieldRule) => {
    updateRule(tabId, rule.id, {
      actions: [
        ...rule.actions,
        { id: generateId(), actionType: 'SET_VISIBLE' as RuleActionType, actionValue: true },
      ],
    });
  };

  const handleUpdateAction = (rule: FieldRule, actId: string, updates: Partial<RuleAction>) => {
    updateRule(tabId, rule.id, {
      actions: rule.actions.map((a) => (a.id === actId ? { ...a, ...updates } : a)),
    });
  };

  const handleRemoveAction = (rule: FieldRule, actId: string) => {
    updateRule(tabId, rule.id, {
      actions: rule.actions.filter((a) => a.id !== actId),
    });
  };

  // Group conditions by groupNo for display
  const groupConditions = (conditions: RuleCondition[]) => {
    const groups = new Map<number, RuleCondition[]>();
    for (const c of conditions) {
      if (!groups.has(c.groupNo)) groups.set(c.groupNo, []);
      groups.get(c.groupNo)!.push(c);
    }
    return Array.from(groups.entries());
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Conditional Logic</label>
        <button
          onClick={handleAddRule}
          className="flex items-center gap-1 text-xs text-purple-600 hover:text-purple-700 font-medium"
        >
          <Plus size={12} /> Add Rule
        </button>
      </div>

      {rules.length === 0 && (
        <div className="text-xs text-gray-400 italic py-2">
          {targetType === 'field'
            ? 'No conditional rules. Add a rule to show/hide/disable this field based on other field values.'
            : `No visibility rules. Add a rule to show/hide this ${targetType} based on field values.`}
        </div>
      )}

      {rules.map((rule) => {
        const expanded = expandedId === rule.id;
        return (
          <div key={rule.id} className="border border-purple-200 rounded-lg bg-white overflow-hidden">
            {/* Header */}
            <div
              className="flex items-center justify-between px-3 py-2 cursor-pointer hover:bg-purple-50/50"
              onClick={() => setExpandedId(expanded ? null : rule.id)}
            >
              <div className="flex items-center gap-2">
                <Zap size={12} className="text-purple-500" />
                <input
                  type="text"
                  value={rule.name}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => updateRule(tabId, rule.id, { name: e.target.value })}
                  className="text-xs font-medium text-gray-700 bg-transparent border-none outline-none w-32"
                />
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={(e) => { e.stopPropagation(); removeRule(tabId, rule.id); }}
                  className="p-0.5 text-gray-300 hover:text-red-500"
                >
                  <Trash2 size={12} />
                </button>
                {expanded ? <ChevronUp size={12} className="text-gray-400" /> : <ChevronDown size={12} className="text-gray-400" />}
              </div>
            </div>

            {/* Expanded body */}
            {expanded && (
              <div className="px-3 pb-3 pt-1 space-y-3 border-t border-purple-100">
                {/* Priority */}
                <div className="flex items-center gap-2">
                  <label className="text-[10px] text-gray-500 font-medium">Priority</label>
                  <input
                    type="number"
                    value={rule.priority}
                    onChange={(e) => updateRule(tabId, rule.id, { priority: Number(e.target.value) })}
                    className="w-16 px-2 py-0.5 border border-gray-200 rounded text-xs focus:outline-none focus:border-purple-400"
                  />
                  <span className="text-[10px] text-gray-400">(lower = applied first)</span>
                </div>

                {/* CONDITIONS */}
                <div>
                  <div className="text-[10px] font-semibold text-purple-600 uppercase mb-1">IF</div>
                  {groupConditions(rule.conditions).map(([groupNo, conds], gi) => (
                    <div key={groupNo}>
                      {gi > 0 && (
                        <div className="flex items-center gap-2 my-1.5">
                          <div className="flex-1 h-px bg-purple-200" />
                          <span className="text-[10px] font-bold text-purple-500 bg-purple-50 px-2 py-0.5 rounded">OR</span>
                          <div className="flex-1 h-px bg-purple-200" />
                        </div>
                      )}
                      {conds.map((cond, ci) => (
                        <div key={cond.id} className="mb-1.5">
                          {ci > 0 && <div className="text-[10px] text-gray-400 font-medium ml-1 mb-0.5">AND</div>}
                          <div className="relative flex flex-col gap-1 bg-gray-50 rounded p-1.5 pr-6">
                            <button
                              onClick={() => handleRemoveCondition(rule, cond.id)}
                              className="absolute top-1 right-1 p-0.5 text-gray-300 hover:text-red-500"
                            >
                              <Trash2 size={11} />
                            </button>

                            {/* Left field */}
                            <select
                              value={cond.leftField}
                              onChange={(e) => handleUpdateCondition(rule, cond.id, { leftField: e.target.value })}
                              className="w-full px-1.5 py-1 border border-gray-200 rounded text-[11px] focus:outline-none focus:border-purple-400 bg-white"
                            >
                              <option value="">Select field...</option>
                              {allFields.map(({ field }) => (
                                <option key={field.id} value={field.fieldCode || field.id}>
                                  {field.label}
                                </option>
                              ))}
                            </select>

                            {/* Operator */}
                            <select
                              value={cond.operator}
                              onChange={(e) => handleUpdateCondition(rule, cond.id, { operator: e.target.value as ConditionOperator })}
                              className="w-full px-1.5 py-1 border border-gray-200 rounded text-[11px] focus:outline-none focus:border-purple-400 bg-white"
                            >
                              {CONDITION_OPERATORS.map((op) => (
                                <option key={op.value} value={op.value}>{op.label}</option>
                              ))}
                            </select>

                            {/* Right value (hide for IS_EMPTY / IS_NOT_EMPTY) */}
                            {cond.operator !== 'IS_EMPTY' && cond.operator !== 'IS_NOT_EMPTY' && (
                              <input
                                type="text"
                                value={String(cond.rightValue ?? '')}
                                onChange={(e) => handleUpdateCondition(rule, cond.id, { rightValue: e.target.value })}
                                className="w-full px-1.5 py-1 border border-gray-200 rounded text-[11px] focus:outline-none focus:border-purple-400"
                                placeholder="value"
                              />
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ))}

                  <div className="flex gap-2 mt-1.5">
                    <button
                      onClick={() => handleAddCondition(rule)}
                      className="text-[10px] text-purple-600 hover:text-purple-700 font-medium"
                    >
                      + AND condition
                    </button>
                    <button
                      onClick={() => handleAddOrGroup(rule)}
                      className="text-[10px] text-purple-600 hover:text-purple-700 font-medium"
                    >
                      + OR group
                    </button>
                  </div>
                </div>

                {/* ACTIONS */}
                <div>
                  <div className="text-[10px] font-semibold text-green-600 uppercase mb-1">THEN</div>
                  {rule.actions.map((act) => (
                    <div key={act.id} className="relative flex flex-col gap-1 bg-gray-50 rounded p-1.5 pr-6 mb-1.5">
                      <button
                        onClick={() => handleRemoveAction(rule, act.id)}
                        className="absolute top-1 right-1 p-0.5 text-gray-300 hover:text-red-500"
                      >
                        <Trash2 size={11} />
                      </button>

                      <select
                        value={act.actionType}
                        onChange={(e) => handleUpdateAction(rule, act.id, { actionType: e.target.value as RuleActionType })}
                        className="w-full px-1.5 py-1 border border-gray-200 rounded text-[11px] focus:outline-none focus:border-green-400 bg-white"
                      >
                        {actionTypes.map((at) => (
                          <option key={at.value} value={at.value}>{at.label}</option>
                        ))}
                      </select>

                      {/* Action value */}
                      {act.actionType === 'SET_VALUE' ? (
                        <input
                          type="text"
                          value={String(act.actionValue ?? '')}
                          onChange={(e) => handleUpdateAction(rule, act.id, { actionValue: e.target.value })}
                          className="w-full px-1.5 py-1 border border-gray-200 rounded text-[11px] focus:outline-none focus:border-green-400"
                          placeholder="value"
                        />
                      ) : act.actionType !== 'CLEAR_VALUE' ? (
                        <select
                          value={String(act.actionValue ?? 'true')}
                          onChange={(e) => handleUpdateAction(rule, act.id, { actionValue: e.target.value === 'true' })}
                          className="w-full px-1.5 py-1 border border-gray-200 rounded text-[11px] focus:outline-none focus:border-green-400 bg-white"
                        >
                          <option value="true">Yes</option>
                          <option value="false">No</option>
                        </select>
                      ) : (
                        <span className="text-[11px] text-gray-400 italic">clears field value</span>
                      )}
                    </div>
                  ))}
                  <button
                    onClick={() => handleAddAction(rule)}
                    className="text-[10px] text-green-600 hover:text-green-700 font-medium mt-1"
                  >
                    + Add action
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
