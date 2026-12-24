import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { MotionConfig } from 'motion/react'
import { RouterProvider } from 'react-router'
import { Toaster } from 'sonner'
import '@fontsource-variable/inter'
import '@fontsource/noto-sans-sinhala/400.css'
import '@fontsource/noto-sans-sinhala/600.css'
import { AuthProvider } from './app/AuthContext'
import { router } from './app/router'
// The website allows only its own style files, so the look of the pop-up messages must be loaded here.
import 'sonner/dist/styles.css'
import './styles/app.css'

// Start the app: put the pages inside the sign-in state, the animations setting and the pop-up messages.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* reducedMotion="user": no movement for people who turned on "reduce motion" in their OS */}
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
      <Toaster position="bottom-right" richColors closeButton />
    </MotionConfig>
  </StrictMode>,
)
