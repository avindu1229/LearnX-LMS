import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { Loader } from '../../../components/Loader'
import { useApi } from '../../../lib/useApi'
import { type CourseSummary, coursesApi } from '../api/coursesApi'
import type { Lang } from '../api/sharedTypes'
import { tutorApi } from '../api/tutorApi'
import { CourseChoices } from '../shared/CourseChoices'
import { JoinCourseFirst } from '../shared/JoinCourseFirst'
import { LanguageChoices } from '../shared/LanguageChoices'
import { BannerNumber, StudyBanner } from '../shared/StudyBanner'
import type { ChatMode } from './chatIdeas'
import { ChatList } from './ChatList'
import { ChatWindow } from './ChatWindow'
import { useChats } from './useChats'

/** The words and the drawing at the top of the two chat pages. */
const looks = {
  TUTOR: {
    title: 'AI tutor',
    subtitle: 'It knows your lessons. Ask anything, in English, සිංහල or Singlish.',
    art: 'network',
  },
  COURSE: {
    title: 'Ask my course',
    subtitle: 'Every answer comes from your lecturer’s notes, and shows where it was found.',
    art: 'book',
  },
} as const

/** AI tutor (mode TUTOR) and Ask my course (mode COURSE) share this page. */
export function AiChatPage({ mode }: { mode: ChatMode }) {
  const courses = useApi(coursesApi.mine, [])
  const usage = useApi(tutorApi.usage, [])
  const left = usage.data ? Math.max(0, usage.data.dailyLimit - usage.data.usedToday) : null
  return (
    <div className="stack">
      <StudyBanner
        ai
        {...looks[mode]}
        side={left === null ? null : <BannerNumber value={left} label="AI questions left today" />}
      />
      <Loader state={courses}>
        {(list) =>
          mode === 'COURSE' && list.length === 0 ? (
            <JoinCourseFirst />
          ) : (
            <Chat mode={mode} courses={list} onSent={usage.reload} />
          )
        }
      </Loader>
    </div>
  )
}

/** The course, the language, my chats and the open chat. */
function Chat({ mode, courses, onSent }: { mode: ChatMode; courses: CourseSummary[]; onSent: () => void }) {
  const [params] = useSearchParams()
  const firstCourse = mode === 'COURSE' ? courses[0].id : 0
  const [courseId, setCourseId] = useState(Number(params.get('course')) || firstCourse)
  const [language, setLanguage] = useState<Lang>('EN')
  const chats = useChats(mode, courseId, language)

  /** Another course starts an empty chat. */
  const changeCourse = (id: number) => {
    setCourseId(id)
    chats.open(null)
  }
  return (
    <>
      <div className="study-options">
        <CourseChoices
          courses={courses}
          value={courseId}
          onChange={changeCourse}
          anyLabel={mode === 'TUTOR' ? 'Any subject' : undefined}
        />
        <LanguageChoices value={language} onChange={setLanguage} />
      </div>
      <div className="chat">
        <ChatList chats={chats.chats} openId={chats.openId} onOpen={chats.open} onDelete={chats.remove} />
        <ChatWindow
          key={chats.windowKey}
          mode={mode}
          chatId={chats.openId}
          courseId={courseId}
          language={language}
          firstTopic={Number(params.get('topic')) || 0}
          firstQuestion={chats.windowKey === 0 ? (params.get('q') ?? '') : ''}
          startChat={chats.start}
          onSent={() => {
            chats.reload()
            onSent()
          }}
        />
      </div>
    </>
  )
}
