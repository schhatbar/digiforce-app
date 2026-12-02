import { useCallback, useState } from "react";
import { Alert } from "react-native";
import { getApiErrorMessage } from "@api/client";
import {
  completeFollowUpMeeting,
  startFollowUpMeeting,
  uploadFollowUpAttachment
} from "@api/salesApi";
import { getMeetingVisitLocation, openMeetingLocationSettings } from "@hooks/useMeetingVisitLocation";
import { useAppToast } from "@hooks/useAppToast";
import {
  startMeetingLocationRecording,
  stopMeetingLocationRecording
} from "../tasks/meetingLocationTask";
import {
  captureClientSelfieForMeeting,
  openCameraSettings
} from "@utils/captureClientSelfieForMeeting";
import type { SalesFollowUp } from "@types/domain";

type CompleteChoice = "selfie" | "skip" | "cancel";

export function useMeetingVisitActions(
  onChanged?: () => void,
  onCompleted?: (followUp: SalesFollowUp) => void
) {
  const toast = useAppToast();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [action, setAction] = useState<"start" | "complete" | "manual" | null>(null);
  const [manualTarget, setManualTarget] = useState<SalesFollowUp | null>(null);

  const withGps = useCallback(async () => {
    const loc = await getMeetingVisitLocation();
    if (!loc.ok) {
      toast.error(loc.message);
      if (loc.code === "denied" && loc.canAskAgain === false) {
        await openMeetingLocationSettings();
      }
      return null;
    }
    return {
      latitude: loc.latitude,
      longitude: loc.longitude,
      accuracy: loc.accuracy,
      capturedAt: loc.capturedAt
    };
  }, [toast]);

  const startMeeting = useCallback(
    async (followUp: SalesFollowUp) => {
      setBusyId(followUp.id);
      setAction("start");
      try {
        const gps = await withGps();
        if (!gps) return;
        await startFollowUpMeeting(followUp.id, gps);
        await startMeetingLocationRecording(followUp.id);
        toast.success("Meeting started. Location is recording until you complete.");
        onChanged?.();
      } catch (error) {
        toast.error(getApiErrorMessage(error, "Could not start meeting."));
      } finally {
        setBusyId(null);
        setAction(null);
      }
    },
    [onChanged, toast, withGps]
  );

  const completeMeeting = useCallback(
    async (followUp: SalesFollowUp) => {
      const choice = await new Promise<CompleteChoice>(resolve => {
        Alert.alert(
          "Complete meeting",
          "You must be within 200m of where you started. A selfie with the client is optional. After complete you must log a Meeting update.",
          [
            { text: "Cancel", style: "cancel", onPress: () => resolve("cancel") },
            { text: "Skip selfie", onPress: () => resolve("skip") },
            { text: "Take selfie", onPress: () => resolve("selfie") }
          ]
        );
      });
      if (choice === "cancel") return;

      setBusyId(followUp.id);
      setAction("complete");
      try {
        if (choice === "selfie") {
          const selfie = await captureClientSelfieForMeeting();
          if (!selfie.ok) {
            toast.error(selfie.message);
            if (selfie.openSettings) await openCameraSettings();
            return;
          }
          await uploadFollowUpAttachment(
            followUp.id,
            { uri: selfie.uri, name: selfie.name, type: selfie.type },
            { kind: "client_selfie" }
          );
        }

        const gps = await withGps();
        if (!gps) return;

        await completeFollowUpMeeting(followUp.id, gps);
        await stopMeetingLocationRecording();
        toast.success("Meeting completed. Log the Meeting update now.");
        onChanged?.();
        onCompleted?.(followUp);
      } catch (error) {
        toast.error(
          getApiErrorMessage(
            error,
            "Could not complete meeting. Walk back within 200m of the start and try again."
          )
        );
      } finally {
        setBusyId(null);
        setAction(null);
      }
    },
    [onChanged, onCompleted, toast, withGps]
  );

  const requestManualEnd = useCallback((followUp: SalesFollowUp) => {
    setManualTarget(followUp);
  }, []);

  const cancelManualEnd = useCallback(() => {
    if (action === "manual") return;
    setManualTarget(null);
  }, [action]);

  const submitManualEnd = useCallback(
    async (payload: { notes: string; endAddress: string }) => {
      const followUp = manualTarget;
      if (!followUp) return;
      setBusyId(followUp.id);
      setAction("manual");
      try {
        await completeFollowUpMeeting(followUp.id, {
          manual: true,
          notes: payload.notes,
          endAddress: payload.endAddress
        });
        await stopMeetingLocationRecording();
        toast.success("Meeting ended. Log the Meeting update now.");
        setManualTarget(null);
        onChanged?.();
        onCompleted?.(followUp);
      } catch (error) {
        toast.error(getApiErrorMessage(error, "Could not end meeting. Check the form and try again."));
      } finally {
        setBusyId(null);
        setAction(null);
      }
    },
    [manualTarget, onChanged, onCompleted, toast]
  );

  return {
    startMeeting,
    completeMeeting,
    requestManualEnd,
    submitManualEnd,
    cancelManualEnd,
    manualTarget,
    busyId,
    startingId: action === "start" ? busyId : null,
    completingId: action === "complete" ? busyId : null,
    endingManuallyId: action === "manual" ? busyId : null
  };
}
