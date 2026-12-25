import { Grid3x3 } from 'lucide-react'
import { useState } from 'react'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import { plural } from '../../../lib/format'
import { useApi } from '../../../lib/useApi'
import { classApi } from '../api/classApi'
import { HeroChip, HeroChips, PageHero } from '../shared/PageHero'
import { SmallNote } from '../shared/SmallNote'
import { type HeatOrder, sortRows, topicNumbers } from './heatNumbers'
import { HeatTable } from './HeatTable'
import { HeatTools } from './HeatTools'
import { NoClasses } from './NoClasses'
import { type ClassPick, useClassPick } from './useClassPick'

/** Lecturer: student × topic grid. Red cells show where to re-teach. */
export function HeatmapPage() {
  const pick = useClassPick()
  return (
    <Loader state={pick.courses}>
      {() => (pick.cid ? <ClassHeatmap key={pick.cid} pick={pick} /> : <NoClasses />)}
    </Loader>
  )
}

/** The heatmap of one class. */
function ClassHeatmap({ pick }: { pick: ClassPick }) {
  const state = useApi(() => classApi.heatmap(pick.cid), [pick.cid])
  const [order, setOrder] = useState<HeatOrder>('weakest')
  return (
    <Loader state={state}>
      {(heatmap) => {
        const topics = topicNumbers(heatmap).filter((t) => t.average != null)
        return (
          <>
            <PageHero
              look="lecturer"
              icon={Grid3x3}
              page="Topic heatmap"
              title={topics[0] ? `Teach ${topics[0].name} again first` : 'No topic results yet'}
              subtitle="Each cell is the score of one student in one topic. Click a name to see that student."
            >
              <HeroChips>
                {topics.slice(0, 3).map((t) => (
                  <HeroChip key={t.id} icon={Grid3x3}>
                    {t.name}: {plural(t.weak, 'weak student')}
                  </HeroChip>
                ))}
              </HeroChips>
              {pick.picker}
            </PageHero>
            <Card>
              {heatmap.students.length === 0 ? (
                <EmptyState title="No students yet" icon={Grid3x3} />
              ) : (
                <>
                  <HeatTools order={order} setOrder={setOrder} />
                  <HeatTable heatmap={heatmap} rows={sortRows(heatmap.students, order)} cid={pick.cid} />
                </>
              )}
            </Card>
            <SmallNote>Scores come from released exams. They are learning indicators, not official marks.</SmallNote>
          </>
        )
      }}
    </Loader>
  )
}
