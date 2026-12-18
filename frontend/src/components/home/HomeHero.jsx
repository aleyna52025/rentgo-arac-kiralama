import { motion } from 'framer-motion'
import BookingPanel from '../booking/BookingPanel'
import { pageLoad, stagger } from '../../styles/motion'
import { tx } from '../../i18n'

export default function HomeHero({ initial, onSubmit }) {
  return (
    <section aria-label={tx('Rezervasyon')} className="relative">
      <div className="relative h-[240px] overflow-hidden bg-[#171b21] sm:h-[340px] lg:h-[max(640px,calc(100svh-68px))]">
        <img
          src="/images/hero-arac.webp"
          alt=""
          width="1920"
          height="1280"
          fetchpriority="high"
          className="hero-photo absolute inset-0 h-full w-full object-cover object-[50%_55%] lg:left-auto lg:right-0 lg:w-[66%]"
        />
        <div className="pointer-events-none absolute inset-0 hidden lg:block">
          <div className="relative mx-auto h-full max-w-site">
            <motion.p
              className="absolute right-6 top-16 max-w-md text-right text-[48px] font-bold leading-[1.1] text-white [text-shadow:0_2px_18px_rgb(0_0_0/0.5)]"
              variants={pageLoad}
              initial="hidden"
              animate="show"
              aria-hidden="true"
            >
              {tx('Yola çıkmak için')}<br />{tx('tek adım kaldı')}
            </motion.p>
          </div>
        </div>
      </div>

      <div className="lg:pointer-events-none lg:absolute lg:inset-0">
        <div className="mx-auto max-w-site px-0 sm:px-6 lg:relative lg:h-full lg:px-0">
          <motion.div
            className="pointer-events-auto w-full lg:absolute lg:left-6 lg:top-1/2 lg:max-w-[392px] lg:-translate-y-1/2"
            variants={stagger(0.1, 0.05)}
            initial="hidden"
            animate="show"
          >
            <motion.div variants={pageLoad} className="border-b border-border bg-white p-5 sm:rounded-md sm:border sm:p-6 sm:shadow-panel">
              <h1 className="mb-1 text-[28px] font-bold text-text lg:text-[22px]">{tx('Araç Kiralama')}</h1>
              <p className="mb-5 text-sm text-muted">{tx('Teslim alma yerini ve tarihleri seçin.')}</p>
              <BookingPanel bare initial={initial} onSubmit={onSubmit} />
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
