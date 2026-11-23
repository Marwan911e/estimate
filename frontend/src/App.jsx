import { useEffect, useState } from 'react'
import { getHello } from './api/client'

function App() {
  const [message, setMessage] = useState('Loading...')

  useEffect(() => {
    getHello()
      .then((data) => setMessage(data.message))
      .catch((error) => setMessage(`Backend not reachable: ${error.message}`))
  }, [])

  return (
    <main>
      <h1>estimate</h1>
      <p>{message}</p>
    </main>
  )
}

export default App
