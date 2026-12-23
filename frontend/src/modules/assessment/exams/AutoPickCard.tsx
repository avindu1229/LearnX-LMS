import { Wand2 } from 'lucide-react'
import type { Dispatch, SetStateAction } from 'react'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { TextField } from '../../../components/FormFields'

/** How many questions to pick, and how many percent of each level. */
export type AutoPick = { count: number; EASY: number; MEDIUM: number; HARD: number }

/** Lets the system choose questions by difficulty. */
export function AutoPickCard({
  auto,
  setAuto,
  autoPick,
}: {
  auto: AutoPick
  setAuto: Dispatch<SetStateAction<AutoPick>>
  autoPick: () => Promise<void>
}) {
  return (
    <Card title="Auto-pick by difficulty" icon={Wand2}>
      <div className="form-row">
        <TextField
          label="How many"
          type="number"
          min={1}
          max={100}
          value={auto.count}
          onChange={(e) => setAuto({ ...auto, count: Number(e.target.value) })}
        />
        <TextField
          label="Easy %"
          type="number"
          value={auto.EASY}
          onChange={(e) => setAuto({ ...auto, EASY: Number(e.target.value) })}
        />
        <TextField
          label="Medium %"
          type="number"
          value={auto.MEDIUM}
          onChange={(e) => setAuto({ ...auto, MEDIUM: Number(e.target.value) })}
        />
        <TextField
          label="Hard %"
          type="number"
          value={auto.HARD}
          onChange={(e) => setAuto({ ...auto, HARD: Number(e.target.value) })}
        />
      </div>
      <div className="form-actions">
        <Button variant="secondary" disabled={auto.EASY + auto.MEDIUM + auto.HARD !== 100} onClick={autoPick}>
          <Wand2 size={16} /> Pick random approved questions
        </Button>
      </div>
    </Card>
  )
}
