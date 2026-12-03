import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowRight,
  BookOpen,
  Brain,
  Check,
  RefreshCw,
  ScanLine,
  Trophy,
  X as XIcon,
} from 'lucide-react'
import { useLang } from '../i18n/LanguageContext.jsx'
import { QUIZ } from '../data/quiz.js'
import { Eyebrow, Heading, Lede } from '../components/ui/Section.jsx'
import { Button } from '../components/ui/Button.jsx'

export function Quiz({ navigate }) {
  const { t, pick } = useLang()
  const [stage, setStage] = useState('intro') // intro | playing | done
  const [index, setIndex] = useState(0)
  const [picked, setPicked] = useState(null)
  const [answers, setAnswers] = useState([])

  const question = QUIZ[index]
  const score = useMemo(() => answers.filter((a) => a.correct).length, [answers])

  const start = () => {
    setStage('playing')
    setIndex(0)
    setPicked(null)
    setAnswers([])
  }

  const choose = (optionIndex) => {
    if (picked !== null) return
    setPicked(optionIndex)
    setAnswers((prev) => [...prev, { id: question.id, picked: optionIndex, correct: optionIndex === question.answer }])
  }

  const next = () => {
    if (index + 1 >= QUIZ.length) {
      setStage('done')
      return
    }
    setIndex((i) => i + 1)
    setPicked(null)
  }

  const tier = score >= 8 ? 'high' : score >= 5 ? 'mid' : 'low'
  const progress = stage === 'done' ? 100 : ((index + (picked !== null ? 1 : 0)) / QUIZ.length) * 100

  return (
    <div className="mx-auto w-full max-w-3xl px-5 pb-24 pt-28 sm:px-8 sm:pt-32">
      <header className="max-w-2xl">
        <Eyebrow icon={Brain}>{t.quiz.eyebrow}</Eyebrow>
        <Heading as="h1">{t.quiz.title}</Heading>
        <Lede>{t.quiz.sub}</Lede>
      </header>

      <div className="mt-12">
        {/* progress rail — present for every stage so the control never jumps */}
        {stage !== 'intro' && (
          <div className="mb-6">
            <div className="flex items-center justify-between text-[11.5px] font-semibold uppercase tracking-[0.14em] faint">
              <span>
                {stage === 'done'
                  ? t.quiz.review
                  : `${t.quiz.question} ${index + 1} ${t.quiz.of} ${QUIZ.length}`}
              </span>
              <span className="tabular-nums">
                {score} / {answers.length || 0}
              </span>
            </div>
            <div className="mt-3 h-1 overflow-hidden rounded-full layer-3">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-mint-400 to-mint-300"
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.4, ease: 'easeOut' }}
              />
            </div>
          </div>
        )}

        <AnimatePresence mode="wait">
          {stage === 'intro' && (
            <motion.div
              key="intro"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="surface-raised p-8 text-center"
            >
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-mint-400/20 bg-mint-500/[0.08]">
                <Brain size={22} className="text-mint-300" strokeWidth={1.9} />
              </span>
              <p className="mt-6 font-display text-[1.6rem] font-bold tabular-nums ink-strong">{QUIZ.length}</p>
              <p className="mt-1 text-[12px] uppercase tracking-[0.14em] faint">{t.quiz.questionsLabel}</p>
              <Button variant="mint" size="lg" className="mt-8" onClick={start}>
                {t.quiz.start}
                <ArrowRight size={16} strokeWidth={2.3} />
              </Button>
            </motion.div>
          )}

          {stage === 'playing' && (
            <motion.div
              key={question.id}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.28, ease: [0.22, 0.61, 0.36, 1] }}
              className="surface-raised overflow-hidden"
            >
              <div className="p-6 sm:p-7">
                <h2 className="font-display text-[1.05rem] font-bold leading-snug ink-strong sm:text-[1.2rem]">
                  {pick(question.q)}
                </h2>

                <ul className="mt-6 space-y-2.5">
                  {pick(question.options).map((option, i) => {
                    const isCorrect = i === question.answer
                    const isPicked = picked === i
                    const revealed = picked !== null

                    let cls = 'hairline layer-1 hover:border-[var(--edge-strong)] hover:layer-3'
                    if (revealed && isCorrect) cls = 'border-mint-400/45 bg-mint-500/[0.1]'
                    else if (revealed && isPicked) cls = 'border-danger-400/45 bg-danger-500/[0.1]'
                    else if (revealed) cls = 'hairline layer-1 opacity-55'

                    return (
                      <li key={i}>
                        <button
                          type="button"
                          onClick={() => choose(i)}
                          disabled={revealed}
                          aria-pressed={isPicked}
                          className={`flex w-full items-start gap-3.5 rounded-2xl border p-4 text-left transition-all duration-200 ${cls} ${
                            revealed ? 'cursor-default' : ''
                          }`}
                        >
                          <span
                            className={`mt-px flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-bold ${
                              revealed && isCorrect
                                ? 'border-mint-400/60 bg-mint-500/25 text-mint-300'
                                : revealed && isPicked
                                  ? 'border-danger-400/60 bg-danger-500/25 text-danger-400'
                                  : 'hairline faint'
                            }`}
                          >
                            {revealed && isCorrect ? (
                              <Check size={11} strokeWidth={3} />
                            ) : revealed && isPicked ? (
                              <XIcon size={11} strokeWidth={3} />
                            ) : (
                              String.fromCharCode(65 + i)
                            )}
                          </span>
                          <span className="text-[13.5px] leading-relaxed ink">{option}</span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </div>

              <AnimatePresence>
                {picked !== null && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.28, ease: 'easeOut' }}
                    className="overflow-hidden border-t hairline"
                  >
                    <div className="p-6 sm:p-7">
                      <p
                        className={`flex items-center gap-2 text-[13px] font-bold uppercase tracking-[0.1em] ${
                          picked === question.answer ? 'text-mint-300' : 'text-danger-400'
                        }`}
                      >
                        {picked === question.answer ? <Check size={14} strokeWidth={3} /> : <XIcon size={14} strokeWidth={3} />}
                        {picked === question.answer ? t.quiz.correct : t.quiz.incorrect}
                      </p>
                      <p className="mt-3 text-[13.5px] leading-[1.8] dim">{pick(question.why)}</p>
                      <Button variant="primary" size="md" className="mt-6" onClick={next}>
                        {index + 1 >= QUIZ.length ? t.quiz.seeResults : t.quiz.nextQuestion}
                        <ArrowRight size={15} strokeWidth={2.3} />
                      </Button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}

          {stage === 'done' && (
            <motion.div
              key="done"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              <div className="surface-raised p-8 text-center">
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-mint-400/20 bg-mint-500/[0.08]">
                  <Trophy size={22} className="text-mint-300" strokeWidth={1.9} />
                </span>
                <p className="mt-6 text-[11.5px] font-semibold uppercase tracking-[0.16em] faint">{t.quiz.yourScore}</p>
                <p className="mt-2 font-display text-[3.2rem] font-extrabold leading-none tabular-nums ink-strong">
                  {score}
                  <span className="text-[1.4rem] font-bold faint">
                    {' '}
                    {t.quiz.scoreOf} {QUIZ.length}
                  </span>
                </p>
                <h2 className="mt-6 font-display text-[1.15rem] font-bold ink-strong">{t.quiz.tiers[tier].title}</h2>
                <p className="mx-auto mt-2.5 max-w-md text-[13.5px] leading-relaxed dim">{t.quiz.tiers[tier].body}</p>

                <div className="mt-8 flex flex-wrap justify-center gap-2.5">
                  <Button variant="mint" size="md" onClick={start}>
                    <RefreshCw size={15} strokeWidth={2.3} />
                    {t.quiz.restart}
                  </Button>
                  <Button variant="ghost" size="md" onClick={() => navigate('learn')}>
                    <BookOpen size={15} strokeWidth={2.2} />
                    {t.quiz.goLearn}
                  </Button>
                  <Button variant="ghost" size="md" onClick={() => navigate('analyze')}>
                    <ScanLine size={15} strokeWidth={2.2} />
                    {t.quiz.goAnalyze}
                  </Button>
                </div>
              </div>

              {/* per-question review */}
              <ul className="surface divide-y divide-white/[0.06]">
                {QUIZ.map((q, i) => {
                  const answer = answers[i]
                  const ok = answer?.correct
                  return (
                    <li key={q.id} className="flex items-start gap-3.5 p-5">
                      <span
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                          ok
                            ? 'border-mint-400/50 bg-mint-500/20 text-mint-300'
                            : 'border-danger-400/50 bg-danger-500/20 text-danger-400'
                        }`}
                      >
                        {ok ? <Check size={11} strokeWidth={3} /> : <XIcon size={11} strokeWidth={3} />}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-medium leading-snug ink">{pick(q.q)}</p>
                        {!ok && (
                          <p className="mt-2 text-[12.5px] leading-relaxed dim">
                            <span className="font-semibold text-mint-300">{t.quiz.correct}: </span>
                            {pick(q.options)[q.answer]}
                          </p>
                        )}
                      </div>
                    </li>
                  )
                })}
              </ul>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
