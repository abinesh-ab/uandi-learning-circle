import { useState, useEffect, useCallback } from 'react'
import { Plus, CheckSquare, Square, Trash2, Target } from 'lucide-react'
import { fetchActionGoals, saveActionGoal, deleteActionGoal } from '../../../services/goalService'
import { makeElementId } from '../../../utils/canvasSerialization'

export default function ActionSpace({ lcSlug = 'the-x-factors', teamMembers = [] }) {
  const [goals, setGoals] = useState([])
  const [loading, setLoading] = useState(true)
  const [filterMember, setFilterMember] = useState('ALL')
  const [showNew, setShowNew] = useState(false)
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('Learning & Growth')
  const [targetDate, setTargetDate] = useState('')
  const [memberKey, setMemberKey] = useState(teamMembers[0]?.id || 'shared')
  const [stepDraft, setStepDraft] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    const list = await fetchActionGoals(lcSlug, filterMember === 'ALL' ? null : filterMember)
    setGoals(list)
    setLoading(false)
  }, [lcSlug, filterMember])

  useEffect(() => {
    load()
  }, [load])

  const handleCreate = async (e) => {
    e.preventDefault()
    if (!title.trim()) return
    const steps = stepDraft
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => ({ id: makeElementId(), title: s, done: false }))
    await saveActionGoal(
      {
        member_key: memberKey,
        title: title.trim(),
        category,
        target_date: targetDate,
        progress: 0,
        progress_target: Math.max(1, steps.length),
        status: 'in_progress',
        steps,
      },
      lcSlug
    )
    setTitle('')
    setStepDraft('')
    setTargetDate('')
    setShowNew(false)
    load()
  }

  const toggleStep = async (goal, stepId) => {
    const nextSteps = (goal.steps || []).map((s) => (s.id === stepId ? { ...s, done: !s.done } : s))
    const doneCount = nextSteps.filter((s) => s.done).length
    const nextGoal = {
      ...goal,
      steps: nextSteps,
      progress: doneCount,
      progress_target: Math.max(1, nextSteps.length),
      status: doneCount === nextSteps.length && nextSteps.length > 0 ? 'completed' : 'in_progress',
    }
    setGoals((prev) => prev.map((g) => (g.id === goal.id ? nextGoal : g)))
    await saveActionGoal(nextGoal, lcSlug)
  }

  const handleDelete = async (id) => {
    setGoals((prev) => prev.filter((g) => g.id !== id))
    await deleteActionGoal(id, lcSlug)
  }

  const memberName = (key) => {
    if (key === 'lc-shared') return 'LC Shared'
    return teamMembers.find((m) => m.id === key)?.name || 'Personal'
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#6FBE4B]">Action Space</p>
          <h1 className="dreamscape-display text-3xl sm:text-4xl font-bold text-[#213D62]">
            Small steps toward big dreams
          </h1>
          <p className="text-sm text-[#30343B]/75 mt-1">
            Dreams don’t need deadlines. But when you’re ready, start with one small step.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={filterMember}
            onChange={(e) => setFilterMember(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[#FFFDF7] border border-[#213D62]/15 text-xs font-bold text-[#213D62]"
          >
            <option value="ALL">All members</option>
            <option value="lc-shared">LC Shared Goals</option>
            {teamMembers.map((m) => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
          <button
            onClick={() => setShowNew((s) => !s)}
            className="px-4 py-2 rounded-xl bg-[#213D62] text-white text-xs font-bold flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> New Goal
          </button>
        </div>
      </div>

      {showNew && (
        <form onSubmit={handleCreate} className="dreamscape-paper-card rounded-3xl p-5 space-y-3 bg-[#FFFDF7]">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Goal title (e.g. Read 12 books)"
              className="sm:col-span-2 px-3.5 py-2.5 rounded-xl bg-[#F8F5ED] border border-[#213D62]/15 text-xs font-semibold"
            />
            <select
              value={memberKey}
              onChange={(e) => setMemberKey(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-[#F8F5ED] border border-[#213D62]/15 text-xs font-bold text-[#213D62]"
            >
              <option value="lc-shared">LC Shared</option>
              {teamMembers.map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Category"
              className="px-3.5 py-2 rounded-xl bg-[#F8F5ED] border border-[#213D62]/15 text-xs"
            />
            <input
              type="text"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              placeholder="Target horizon (optional, e.g. Dec 2027)"
              className="px-3.5 py-2 rounded-xl bg-[#F8F5ED] border border-[#213D62]/15 text-xs"
            />
          </div>
          <textarea
            rows={3}
            value={stepDraft}
            onChange={(e) => setStepDraft(e.target.value)}
            placeholder={'Action steps (one per line):\nChoose next book\nRead 20 mins daily'}
            className="w-full px-3.5 py-2 rounded-xl bg-[#F8F5ED] border border-[#213D62]/15 text-xs resize-none"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowNew(false)} className="px-4 py-2 text-xs font-bold text-[#30343B]/70">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-[#6FBE4B] text-white text-xs font-bold">
              Add Goal
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2].map((n) => <div key={n} className="h-40 rounded-3xl bg-[#213D62]/5 animate-pulse" />)}
        </div>
      ) : goals.length === 0 ? (
        <div className="dreamscape-paper-card rounded-3xl p-10 text-center max-w-md mx-auto space-y-3 bg-[#FFFDF7]">
          <Target className="w-10 h-10 text-[#6FBE4B] mx-auto" />
          <h2 className="dreamscape-display text-xl font-bold text-[#213D62]">No goals tracked yet</h2>
          <p className="text-xs text-[#30343B]/70">
            Add one here or click “Track in Action Space” on any checklist inside your vision board.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {goals.map((goal) => {
            const steps = goal.steps || []
            const done = steps.filter((s) => s.done).length
            const pct = steps.length > 0 ? Math.round((done / steps.length) * 100) : 0
            return (
              <div key={goal.id} className="dreamscape-paper-card rounded-3xl p-5 space-y-3 bg-[#FFFDF7]">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#DCD5EF]/70 text-[#213D62]">
                        {memberName(goal.member_key)}
                      </span>
                      <span className="text-[10px] font-semibold text-[#6FBE4B]">{goal.category}</span>
                      {goal.target_date && (
                        <span className="text-[10px] text-[#30343B]/55">· {goal.target_date}</span>
                      )}
                    </div>
                    <h3 className="dreamscape-display text-lg font-bold text-[#213D62] mt-1">{goal.title}</h3>
                  </div>
                  <button
                    onClick={() => handleDelete(goal.id)}
                    className="p-1.5 text-[#30343B]/40 hover:text-rose-600"
                    title="Delete goal"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Progress bar */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] font-bold text-[#213D62]">
                    <span>{goal.status === 'completed' ? 'Completed 🎉' : 'In progress'}</span>
                    <span>{done} / {steps.length || 1} steps ({pct}%)</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[#F8F5ED] overflow-hidden border border-[#213D62]/10">
                    <div className="h-full bg-[#6FBE4B] transition-all" style={{ width: `${pct}%` }} />
                  </div>
                </div>

                {/* Steps */}
                <div className="space-y-1.5 pt-1">
                  {steps.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => toggleStep(goal, s.id)}
                      className="w-full flex items-center gap-2 text-left text-xs py-1 hover:text-[#213D62]"
                    >
                      {s.done ? (
                        <CheckSquare className="w-4 h-4 text-[#6FBE4B] shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 text-[#213D62]/40 shrink-0" />
                      )}
                      <span className={s.done ? 'line-through text-[#30343B]/50' : 'text-[#30343B]'}>{s.title}</span>
                    </button>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
