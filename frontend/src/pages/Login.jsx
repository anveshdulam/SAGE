import { SignIn, useAuth } from '@clerk/clerk-react'
import { useLocation, Navigate } from 'react-router-dom'

export default function Login() {
  const { isSignedIn, isLoaded } = useAuth()
  const location = useLocation()
  const redirectUrl = location.state?.from?.pathname || "/dashboard"

  if (isLoaded && isSignedIn) {
    return <Navigate to={redirectUrl} replace />
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-bg">
      <SignIn path="/login" routing="path" signUpUrl="/sign-up" fallbackRedirectUrl={redirectUrl} />
    </div>
  )
}
