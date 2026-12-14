import Button from "../../components/Button/Button";
import styles from "./FormActions.module.css";

interface Props {
  /** 수정 모드 — 제출 라벨이 "저장"이 되고 삭제 버튼이 나온다. */
  editing: boolean;
  /** 제출(생성/수정) 진행 중. */
  pending: boolean;
  /** 삭제 버튼 라벨, 예: "훈련 삭제". */
  deleteLabel: string;
  onDelete: () => void;
  /** 삭제 진행 중 — 버튼을 비활성화한다. */
  deleting: boolean;
}

/** 엔티티 폼 모달(훈련·부상·인바디 등) 하단의 제출 + 삭제 버튼 묶음.
 *  `<form>` 안에 두면 제출 버튼이 폼 submit 을 트리거한다. */
export default function FormActions({
  editing,
  pending,
  deleteLabel,
  onDelete,
  deleting,
}: Props) {
  return (
    <div className={styles.actions}>
      <Button type="submit" loading={pending}>
        {editing ? "저장" : "등록"}
      </Button>
      {editing && (
        <button
          type="button"
          className={styles.delete}
          onClick={onDelete}
          disabled={deleting}
        >
          {deleteLabel}
        </button>
      )}
    </div>
  );
}
