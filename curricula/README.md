# Curricula

Training content for SolarMind-XR, licensed under [CC BY 4.0](LICENSE.md).

- [`tutor/`](tutor/): Socratic dialogue trees for each fault scenario, in Arabic and English. The format is documented in [packages/socratic-tutor](../packages/socratic-tutor/README.md).

| File | Scenario | Learning goal |
|---|---|---|
| `tutor/generator-overload.json` | 1. Generator overload and voltage sag | Relate AC charging to the generator subscription; V = I × R on the shared cable; size the charge current |
| `tutor/summer-bms-cutoff.json` | 2. Summer heat and BMS cell-imbalance cutoff | Read BMS alarms; why an aged cell runs ahead; BMS communication and temperature derating |
| `tutor/iec-safety-audit.json` | 3. IEC safety audit | DC surge protection, battery breaker sizing, frame earthing |

Content is kept as JSON so that engineers and educators can review, translate and extend it without changing code. Engineering content should be reviewed by a qualified electrical engineer before use with trainees.
