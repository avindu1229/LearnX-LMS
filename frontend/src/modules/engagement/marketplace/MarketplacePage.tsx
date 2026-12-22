import { Search, ShoppingCart, Store } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { TextField } from '../../../components/FormFields'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import { PageHeader } from '../../../components/PageHeader'
import { Pagination } from '../../../components/Pagination'
import { useApi } from '../../../lib/useApi'
import { marketplaceApi } from '../api/marketplaceApi'
import { CatalogCard } from './CatalogCard'

/** All courses that a student can buy. */
export function MarketplacePage() {
  const [search, setSearch] = useState('')
  const [applied, setApplied] = useState('')
  const [page, setPage] = useState(1)
  const state = useApi(() => marketplaceApi.catalog({ search: applied || undefined, page }), [applied, page])
  return (
    <>
      <PageHeader
        title="Course marketplace"
        subtitle="Pick a course and the month you want, add it to your cart, then pay by bank transfer."
        actions={
          <Link className="btn btn-secondary" to="/student/cart">
            <ShoppingCart size={16} />
            My cart
          </Link>
        }
      />
      <form
        className="row"
        style={{ marginBottom: '1rem', alignItems: 'end' }}
        onSubmit={(e) => {
          e.preventDefault()
          setPage(1)
          setApplied(search.trim())
        }}
      >
        <TextField
          label="Search"
          placeholder="Course name, code or subject"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Button variant="secondary">
          <Search size={16} />
          Search
        </Button>
      </form>
      <Loader state={state}>
        {(data) =>
          data.items.length === 0 ? (
            <Card>
              <EmptyState title="No courses found" icon={Store}>
                Try another search.
              </EmptyState>
            </Card>
          ) : (
            <>
              <div className="grid-3">
                {data.items.map((c) => (
                  <CatalogCard key={c.id} course={c} onAdded={state.reload} />
                ))}
              </div>
              <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPage={setPage} />
            </>
          )
        }
      </Loader>
    </>
  )
}
