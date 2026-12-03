import { Hero } from '../components/home/Hero.jsx'
import { HowItWorks } from '../components/home/HowItWorks.jsx'
import { Features } from '../components/home/Features.jsx'
import { ScamStrip } from '../components/home/ScamStrip.jsx'
import { Trust } from '../components/home/Trust.jsx'

export function Home({ navigate }) {
  return (
    <>
      <Hero navigate={navigate} />
      <HowItWorks />
      <Features />
      <ScamStrip navigate={navigate} />
      <Trust />
    </>
  )
}
