import Link from 'next/link'
import { Fish, Map, Trophy, Users, Brain, TrendingUp } from 'lucide-react'

const features = [
  {
    icon: Fish,
    title: 'AI Fish Recognition',
    desc: 'Snap a photo — get species, weight estimate & fun facts in 1.5 sec',
    color: 'text-teal-400',
  },
  {
    icon: TrendingUp,
    title: 'Bite Forecast',
    desc: '10-day hourly forecast powered by weather, moon phase & crowd data',
    color: 'text-amber-400',
  },
  {
    icon: Map,
    title: 'Secret Spots',
    desc: 'Privacy-first map. Your best spots stay yours — zero risk of leaking',
    color: 'text-teal-300',
  },
  {
    icon: Trophy,
    title: 'Tournaments',
    desc: 'Flash, weekend & season tournaments with live leaderboards',
    color: 'text-amber-300',
  },
  {
    icon: Users,
    title: 'Clubs',
    desc: 'Private clubs with shared spots, group sessions & club leagues',
    color: 'text-teal-400',
  },
  {
    icon: Brain,
    title: 'AI Assistant',
    desc: '"Cast" knows every fishing technique, regulation & spot in your area',
    color: 'text-purple-400',
  },
]

const stats = [
  { value: '500K+', label: 'Verified spots' },
  { value: '2M+', label: 'Catches logged' },
  { value: '94%', label: 'Fish ID accuracy' },
  { value: '40+', label: 'Countries' },
]

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-gradient-water text-teal-50">
      {/* Nav */}
      <nav className="fixed top-0 inset-x-0 z-50 glass-card rounded-none border-0 border-b border-teal-900/30 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-teal-500 rounded-xl flex items-center justify-center text-xl">🎣</div>
            <span className="font-display font-bold text-xl text-teal-100">CASTLY</span>
          </div>
          <div className="hidden md:flex items-center gap-6 text-sm text-teal-300">
            <Link href="#features" className="hover:text-teal-100 transition-colors">Features</Link>
            <Link href="#how-it-works" className="hover:text-teal-100 transition-colors">How it works</Link>
            <Link href="/app/map" className="hover:text-teal-100 transition-colors">Explore Map</Link>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/login" className="btn-ghost text-sm">Sign in</Link>
            <Link href="/register" className="btn-primary text-sm py-2">Get Started Free</Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="pt-32 pb-20 px-6 text-center relative overflow-hidden">
        {/* Animated water circles */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full border border-teal-500/10 ripple-effect" style={{ animationDelay: '0s' }} />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 rounded-full border border-teal-400/15 ripple-effect" style={{ animationDelay: '0.5s' }} />
        </div>

        <div className="max-w-4xl mx-auto relative">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-teal-900/40 border border-teal-700/30 rounded-full text-teal-300 text-sm mb-8">
            <span className="w-2 h-2 rounded-full bg-teal-400 animate-pulse" />
            84/100 bite score · Sunrise in 2h — perfect time to cast
          </div>

          <h1 className="font-display text-5xl md:text-7xl font-bold mb-6 leading-tight">
            Your waters.{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-400 to-amber-400">
              Your catch.
            </span>
          </h1>

          <p className="text-xl text-teal-300 max-w-2xl mx-auto mb-10">
            The social network built for anglers — AI bite forecasts, private spot maps,
            catch diaries, tournaments & a community that speaks fishing.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/register" className="btn-primary text-lg py-4 px-8">
              Start for Free 🎣
            </Link>
            <Link href="/app/map" className="btn-secondary text-lg py-4 px-8">
              Explore Spots Map
            </Link>
          </div>

          <p className="mt-4 text-sm text-teal-500">No credit card · iOS & Android · Works offline</p>
        </div>
      </section>

      {/* Stats */}
      <section className="py-12 border-y border-teal-900/30 bg-navy-900/40">
        <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8 px-6 text-center">
          {stats.map((stat) => (
            <div key={stat.label}>
              <div className="font-display text-4xl font-bold text-teal-400 mb-1">{stat.value}</div>
              <div className="text-teal-500 text-sm">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-24 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="font-display text-4xl font-bold mb-4">Everything a real angler needs</h2>
            <p className="text-teal-400 text-lg max-w-2xl mx-auto">
              Built by fishermen, for fishermen. No bloat — just the features that matter on and off the water.
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feat) => (
              <div key={feat.title} className="glass-card p-6 hover:border-teal-700/50 transition-colors duration-200 group">
                <feat.icon className={`w-8 h-8 ${feat.color} mb-4 group-hover:scale-110 transition-transform duration-200`} />
                <h3 className="font-semibold text-lg mb-2 text-teal-100">{feat.title}</h3>
                <p className="text-teal-400 text-sm leading-relaxed">{feat.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="py-24 px-6 bg-navy-900/40">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="font-display text-4xl font-bold mb-16">In 3 steps</h2>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { step: '01', icon: '📍', title: 'Find your spot', desc: 'Open the map, see bite forecasts for every spot, navigate there.' },
              { step: '02', icon: '🎣', title: 'Fish & log', desc: 'Snap a photo — AI IDs the fish, fills weight & species automatically.' },
              { step: '03', icon: '🏆', title: 'Share & compete', desc: 'Post your catch, join tournaments, build your reputation.' },
            ].map((step) => (
              <div key={step.step} className="flex flex-col items-center">
                <div className="w-16 h-16 bg-teal-900/50 border border-teal-700/40 rounded-2xl flex items-center justify-center text-3xl mb-4">
                  {step.icon}
                </div>
                <div className="text-teal-600 text-xs font-mono mb-2">{step.step}</div>
                <h3 className="font-semibold text-lg mb-2">{step.title}</h3>
                <p className="text-teal-400 text-sm">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-6 text-center">
        <div className="max-w-2xl mx-auto glass-card p-12">
          <div className="text-5xl mb-4">🎣</div>
          <h2 className="font-display text-3xl font-bold mb-4">Ready to level up your fishing?</h2>
          <p className="text-teal-400 mb-8">Join 50,000+ anglers already using CASTLY. Free forever — upgrade when you want more.</p>
          <Link href="/register" className="btn-primary text-lg py-4 px-10">
            Create Free Account
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-teal-900/30 py-8 px-6 text-center text-teal-600 text-sm">
        <p>© 2025 CASTLY. Built for anglers, by anglers.</p>
      </footer>
    </div>
  )
}
