import { registerPlugin } from "@capacitor/core";

/** Native iOS plugin (ios/App/App/SubjectLift.swift): Apple Vision subject lifting, iOS 17+. */
export const SubjectLift = registerPlugin<{ lift(o: { image: string }): Promise<{ image: string }> }>("SubjectLift");
