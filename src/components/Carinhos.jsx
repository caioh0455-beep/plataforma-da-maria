import { CloseIcon, LockIcon, GiftIcon } from './Icons'

export default function Carinhos({ rewards, onClose }) {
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

        <div className="carinhos-grid">
          {rewards.map(reward => (
            <article
              className={`carinho-card ${reward.unlocked ? 'unlocked' : 'locked'}`}
              key={reward.id}
            >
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
      </div>
    </div>
  )
}
