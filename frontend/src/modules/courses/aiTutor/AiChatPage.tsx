import { BookOpen, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { Card } from '../../../components/Card'
import { EmptyState } from '../../../components/Messages'
import { PageHeader } from '../../../components/PageHeader'
import { useApi } from '../../../lib/useApi'
import { coursesApi } from '../api/coursesApi'
import type { Lang } from '../api/sharedTypes'
import { tutorApi } from '../api/tutorApi'
import { ChatList } from './ChatList'
import { ChatOptions } from './ChatOptions'
import { ChatWindow } from './ChatWindow'
import { useChatActions } from './useChatActions'

/**
 * AI tutor (mode TUTOR) and Ask My Course (mode COURSE) share this page.
 * COURSE answers come only from the course's published materials and show their sources.
 */
export function AiChatPage({ mode }: { mode: 'TUTOR' | 'COURSE' }) {
  const [params] = useSearchParams()
  const courses = useApi(coursesApi.mine, [])
  const [courseId, setCourseId] = useState<number>(Number(params.get('course')) || 0)
  const effectiveCourse = courseId || (mode === 'COURSE' ? (courses.data?.[0]?.id ?? 0) : 0)
  const convs = useApi(() => tutorApi.conversations(), [])
  const list = (convs.data ?? []).filter(
    (c) => c.mode === mode && (mode === 'TUTOR' || c.courseId === effectiveCourse),
  )
  const [active, setActive] = useState<number | null>(null)
  const [language, setLanguage] = useState<Lang>('EN')
  const usage = useApi(tutorApi.usage, [])

  const { newChat, remove } = useChatActions(mode, effectiveCourse, language, convs, setActive, active)

  const title = mode === 'TUTOR' ? 'AI tutor' : 'Ask my course'
  const subtitle =
    mode === 'TUTOR'
      ? 'Your personal learning assistant. Ask anything, in English, සිංහල or Singlish.'
      : 'Answers come only from your course materials, with the source shown under each answer.'
  return (
    <>
      <PageHeader
        title={title}
        subtitle={subtitle}
        actions={
          usage.data ? (
            <span className="badge badge-violet">
              <Sparkles size={12} /> {usage.data.usedToday} / {usage.data.dailyLimit} AI questions today
            </span>
          ) : null
        }
      />
      <ChatOptions
        mode={mode}
        effectiveCourse={effectiveCourse}
        setCourseId={setCourseId}
        setActive={setActive}
        courses={courses}
        language={language}
        setLanguage={setLanguage}
      />
      {mode === 'COURSE' && courses.data && courses.data.length === 0 ? (
        <Card>
          <EmptyState title="Join a course first" icon={BookOpen}>
            Ask my course works with the materials of a course you are enrolled in.
          </EmptyState>
        </Card>
      ) : (
        <div className="chat">
          <ChatList
            newChat={newChat}
            allChats={convs}
            chats={list}
            active={active}
            setActive={setActive}
            remove={remove}
          />
          <ChatWindow
            key={active ?? 'new'}
            conversationId={active}
            language={language}
            ensure={newChat}
            mode={mode}
            initial={params.get('q') ?? ''}
            onSent={() => {
              convs.reload()
              usage.reload()
            }}
          />
        </div>
      )}
    </>
  )
}
