import React from "react";
import TermsAndConditions from "./TermsAndConditions";

interface TermsOfServiceProps {
  onNavigateToScreen: (screenId: string) => void;
}

export default function TermsOfService({ onNavigateToScreen }: TermsOfServiceProps) {
  return <TermsAndConditions onNavigateToScreen={onNavigateToScreen} />;
}
