import Header from '../components/Header'
import Footer from '../components/Footer'
import { useDispatch, useSelector } from 'react-redux'
import Products from './Products'
import PendulumReveal from '../components/PendulumReveal'
import {
  selectActiveSubCategory,
  selectIsSubCategoryPinned,
  setActiveSubCategory,
} from '../store/reducres/productSlice'

const Home = () => {
  const dispatch = useDispatch()
  const user = useSelector((state) => state?.userReducer?.user)
  const activeSubCategory = useSelector(selectActiveSubCategory)
  const isSubCategoryPinned = useSelector(selectIsSubCategoryPinned)

  const scrollToProducts = () => {
    const productsEl = document.getElementById('home-products')
    productsEl?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const handleTabSelect = (theme) => {
    dispatch(setActiveSubCategory(theme.tab))
  }

  const handleHeroCta = (theme) => {
    if (theme?.tab) {
      dispatch(setActiveSubCategory(theme.tab))
    }
    scrollToProducts()
  }

  return (
    <div className="min-h-screen w-full flex flex-col bg-[rgb(var(--background))] text-[rgb(var(--text-primary))]">
      <Header />

      <main className="flex-1 pt-[180px] md:pt-[122px]">
        <section className="max-w-7xl mx-auto px-3 pt-3 pb-4 sm:px-6 sm:pt-5 sm:pb-6 lg:px-8 lg:pt-6">
          <PendulumReveal
            selectedTab={isSubCategoryPinned ? activeSubCategory : undefined}
            onTabSelect={handleTabSelect}
            onCtaClick={handleHeroCta}
          />
        </section>

        {user?.name && (
          <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pb-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--surface))] px-5 py-3 shadow-sm">
              <p className="text-sm sm:text-base font-medium text-[rgb(var(--text-secondary))]">
                Welcome back,{' '}
                <span className="font-semibold text-[rgb(var(--text-primary))]">
                  {user.name}
                </span>
              </p>
              <span className="text-[11px] uppercase tracking-[0.18em] font-semibold text-[rgb(var(--primary))]">
                Curated Home Essentials
              </span>
            </div>
          </section>
        )}

        <section
          id="home-products"
          className="max-w-8xl mx-auto px-3 sm:px-6 lg:px-8 pb-12"
        >
          <Products embedded />
        </section>
      </main>

      <Footer />
    </div>
  )
}

export default Home
