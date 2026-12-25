import Modal from "../common/Modal";
import NavIcon from "../finance/NavIcon";
import { primary } from "../finance/ui";

export default function CelebrationDialog({ plan, onClose }) {
  return <Modal title="Chúc mừng bạn!" size="sm" onClose={onClose}
    footer={<button type="button" className={`${primary} w-full`} onClick={onClose}>Xong</button>}>
    <div className="grid justify-items-center gap-4 py-3 text-center">
      <span aria-hidden="true" className="zw-stamp grid size-18 place-items-center rounded-full bg-emerald-600 text-white"><NavIcon name="check" size={36} /></span>
      <p className="text-base leading-7">Bạn đã hoàn thành <strong className="break-words">{plan.title}</strong>.<br />Kế hoạch nằm trong mục Hoàn thành.</p>
    </div>
  </Modal>;
}
