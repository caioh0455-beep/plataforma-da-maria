import { CloseIcon, LockIcon, GiftIcon, SparklesIcon } from './Icons'

export default function Carinhos({ rewards, stats, newRewardId, onClose }) {
  const groups = [...new Set(rewards.map(reward => reward.group))]

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal carinhos-modal" onClick={event => event.stopPropagation()}>
        <button className="modal-close" onClick={onClose} title="Fechar">
          <CloseIcon size={18} />
        </button>
        <div className="carinhos-heading">
          <span className="settings-icon"><GiftIcon size={22} /></span>
          <div>
            <span className="eyebrow">RECOMPENSAS</span>
            <h2>Carinhos para receber</h2>
          </div>
        </div>
        <p className="muted carinhos-intro">
          Cada tópico estudado é um passo. As recompensas aparecem quando você chega lá — sem pressa.
        </p>

        <div className="rewards-summary">
          <div className="summary-item">
            <strong>{stats.level.emoji}</strong>
            <span>{stats.level.name}</span>
          </div>
          <div className="summary-item">
            <strong>{stats.total}</strong>
            <span>tópicos estudados</span>
          </div>
          <div className="summary-item">
            <strong>{stats.streak}</strong>
            <span>dias seguidos</span>
          </div>
          <div className="summary-item">
            <strong>{stats.percent}%</strong>
            <span>do caderno</span>
          </div>
        </div>

        <div className="level-track">
          <div className="level-track-label">
            <span>{stats.level.name}</span>
            <span>{stats.nextLevel ? `Próximo: ${stats.nextLevel.name}` : 'Nível máximo alcançado'}</span>
          </div>
          <div className="level-bar">
            <span style={{ width: `${Math.round(stats.levelProgress * 100)}%` }} />
          </div>
        </div>

        {groups.map(group => (
          <section className="reward-group" key={group}>
            <h3>{group}</h3>
            <div className="carinhos-grid">
              {rewards.filter(reward => reward.group === group).map(reward => (
                <article
                  className={`carinho-card ${reward.unlocked ? 'unlocked' : 'locked'} ${reward.id === newRewardId ? 'novo' : ''}`}
                  key={reward.id}
                >
                  {reward.id === newRewardId && <span className="novo-badge"><SparklesIcon size={11} /> NOVO</span>}
                  <span className="carinho-emoji">
                    {reward.unlocked ? reward.emoji : <LockIcon size={24} />}
                  </span>
                  <h3>{reward.title}</h3>
                  <p>{reward.unlocked ? reward.message : reward.goal}</p>
                  <div className="carinho-progress">
                    <span style={{ width: `${Math.round((reward.progress / reward.target) * 100)}%` }} />
                  </div>
                  <small>{reward.unlocked ? 'Desbloqueado' : `${reward.progress} de ${reward.target}`}</small>
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
