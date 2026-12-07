import { Link, useNavigate, useParams } from 'react-router-dom'
import { BottomNav } from '../components/BottomNav'
import { inventoryTotals, lineNet } from '../data/mock'
import { useApp } from '../context/AppContext'
import type { InventoryCategory, InventoryLine } from '../types'

const CATEGORY_LABEL: Record<InventoryCategory, string> = {
  jetrock: 'JetRock stone / panels',
  epoxy: 'Epoxy kits',
  other: 'Other items',
}

function Steppers({
  line,
  onAdj,
}: {
  line: InventoryLine
  onAdj: (field: 'ordered' | 'returned' | 'used' | 'damaged', delta: number) => void
}) {
  const fields = [
    ['ordered', 'ORD'],
    ['returned', 'RET'],
    ['used', 'USED'],
    ['damaged', 'DMG'],
  ] as const
  return (
    <div className="steppers">
      {fields.map(([field, label]) => (
        <div className="stepper" key={field}>
          <span className="label">{label}</span>
          <button type="button" aria-label={`Increase ${label}`} onClick={() => onAdj(field, 1)}>
            +
          </button>
          <div className="val">{line[field]}</div>
          <button type="button" aria-label={`Decrease ${label}`} onClick={() => onAdj(field, -1)}>
            −
          </button>
        </div>
      ))}
    </div>
  )
}

export function Inventory() {
  const { id = '' } = useParams()
  const { getJob, adjustInventory } = useApp()
  const navigate = useNavigate()
  const job = getJob(id)

  if (!job) {
    return (
      <div className="app-shell page">
        <p>Job not found.</p>
        <Link to="/">Back</Link>
      </div>
    )
  }

  const totals = inventoryTotals(job.inventory)
  const cats: InventoryCategory[] = ['jetrock', 'epoxy', 'other']

  return (
    <div className="app-shell">
      <div className="page">
        <button type="button" className="back-link" onClick={() => navigate(`/jobs/${job.id}`)}>
          ← Brief
        </button>
        <div className="page-header">
          <div>
            <h1>Inventory</h1>
            <p className="page-sub">{job.projectNo}</p>
          </div>
        </div>

        <div className="card">
          <div className="inv-summary">
            <div>
              <div className="n">{totals.ordered}</div>
              <div className="l">ORDERED</div>
            </div>
            <div>
              <div className="n">{totals.used}</div>
              <div className="l">USED</div>
            </div>
            <div>
              <div className="n">{totals.returned}</div>
              <div className="l">RETURNED</div>
            </div>
            <div>
              <div className="n">{totals.damaged}</div>
              <div className="l">DAMAGED</div>
            </div>
          </div>
          <div className="inv-net">Remaining on truck (net): {totals.net}</div>
        </div>

        {cats.map((cat) => {
          const lines = job.inventory.filter((l) => l.category === cat)
          return (
            <div key={cat}>
              <div className="section-label">{CATEGORY_LABEL[cat]}</div>
              {lines.length === 0 ? (
                <div className="card muted">None on this job.</div>
              ) : (
                lines.map((line) => (
                  <div className="card" key={line.id}>
                    <div className="inv-row">
                      <div className="inv-meta">
                        <h3>{line.name}</h3>
                        <p>{line.detail}</p>
                        <div className="inv-net-line">Net {lineNet(line)}</div>
                      </div>
                      <Steppers
                        line={line}
                        onAdj={(field, delta) =>
                          void adjustInventory(job.id, line.id, field, delta)
                        }
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          )
        })}
      </div>
      <BottomNav mode="job" jobId={job.id} />
    </div>
  )
}
