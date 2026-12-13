"use client";

import { useEffect, useState } from "react";
import { NameDialog } from "../../../components/room/NameDialog";
import { RoomErrorScreen } from "../../../components/room/RoomStatusScreens";
import { RoomView } from "../../../components/room/RoomView";
import { getSessionName, setDisplayName } from "../../../lib/identity";
import { isValidCode, normalizeCode } from "../../../lib/validation";

export default function RoomPage({ params }: { params: { code: string } }) {
  const code = normalizeCode(decodeURIComponent(params.code));
  // undefined = still reading sessionStorage (avoids a flash of the name dialog)
  const [name, setName] = useState<string | null | undefined>(undefined);

  useEffect(() => setName(getSessionName()), []);

  if (!isValidCode(code)) {
    return (
      <RoomErrorScreen
        title="That room link isn't valid"
        message="Room codes are 6 letters and numbers. Check the link and try again."
      />
    );
  }
  if (name === undefined) return <div className="min-h-dvh bg-mat" />;
  if (name === null) {
    return (
      <NameDialog
        code={code}
        onSubmit={(n) => {
          setDisplayName(n);
          setName(n);
        }}
      />
    );
  }
  return <RoomView code={code} name={name} />;
}
