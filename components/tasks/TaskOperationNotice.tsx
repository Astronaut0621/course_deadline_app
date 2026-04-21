import React from "react";
import { InlineNotice } from "../common/InlineNotice";

type TaskOperationNoticeType = "success" | "error" | "info" | "warning";

type TaskOperationNoticeProps = {
  message: string;
  type?: TaskOperationNoticeType;
  onClose?: () => void;
};

export function TaskOperationNotice({ message, type = "info", onClose }: TaskOperationNoticeProps) {
  if (!message) {
    return null;
  }

  return <InlineNotice message={message} type={type} onClose={onClose} />;
}
