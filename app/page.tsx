import Contact from './contact'
import About from './about'
import Navigation from './navigation'
import Hero from './hero'
import Work from './shorts'

export default function Home() {
  return (
    <main>
      <Navigation />
      <Hero />
      <Work />
      <About />
      <Contact />
    </main>
  )
}
