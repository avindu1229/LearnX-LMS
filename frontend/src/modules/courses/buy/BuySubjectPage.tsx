import { ArrowLeft, ShoppingCart } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { Loader } from '../../../components/Loader'
import { Stagger, StaggerItem } from '../../../components/motion/Stagger'
import { PageHeader } from '../../../components/PageHeader'
import { useApi } from '../../../lib/useApi'
import { type ClassWithCourse, monthsApi } from '../api/monthsApi'
import { ClassCard } from '../classes/ClassCard'
import { Choices } from '../shared/Choices'
import { ClassPrice } from './ClassPrice'
import { OpenTopics } from './OpenTopics'
import { loadPrices } from './monthPrice'

/** Student: the classes of one course from all its lecturers, with the price. */
export function BuySubjectPage() {
  const id = Number(useParams().subjectId)
  const state = useApi(async () => (await monthsApi.browse()).filter((i) => i.course.subject.id === id), [id])
  return (
    <Loader state={state}>
      {(list) => (
        <>
          <Link className="back-link" to="/buy-classes">
            <ArrowLeft size={15} /> All courses
          </Link>
          <PageHeader
            title={list.length ? `${list[0].course.subject.name} classes` : 'No classes in this course'}
            subtitle="Open a class to look inside its months before you buy."
            actions={
              <Link className="btn btn-secondary" to="/student/cart">
                <ShoppingCart size={16} /> My cart
              </Link>
            }
          />
          <ClassesToBuy list={list} />
        </>
      )}
    </Loader>
  )
}

/** The class cards. With more than one grade, the student can choose a grade first. */
function ClassesToBuy({ list }: { list: ClassWithCourse[] }) {
  const courseIds = [...new Set(list.map((item) => item.course.id))]
  const prices = useApi(() => loadPrices(courseIds), courseIds)
  const [grade, setGrade] = useState(0)
  const grades = [...new Set(list.map((item) => item.course.grade ?? 0))]
    .filter(Boolean)
    .sort((a, b) => a - b)
  const shown = list.filter((item) => !grade || !item.course.grade || item.course.grade === grade)
  return (
    <div className="stack">
      {grades.length > 1 ? (
        <Choices
          label="Grade"
          value={grade}
          options={[{ value: 0, label: 'All' }, ...grades.map((g) => ({ value: g, label: `Grade ${g}` }))]}
          onChange={setGrade}
        />
      ) : null}
      <Stagger key={grade} className="course-grid">
        {shown.map((item) => (
          <StaggerItem key={item.class.id}>
            <ClassCard item={item.class} course={item.course} student>
              <OpenTopics item={item} list={list} />
              <ClassPrice shop={prices.data?.find((shop) => shop.id === item.course.id)} />
            </ClassCard>
          </StaggerItem>
        ))}
      </Stagger>
    </div>
  )
}
