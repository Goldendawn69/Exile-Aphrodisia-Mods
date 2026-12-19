using BepInEx;

namespace Goldendawn69.Aphrodisia
{
    [BepInPlugin("goldendawn69.aphrodisia.autodevmode", "Aphrodisia Auto Dev Mode", "0.1.0")]
    public sealed class AutoDevMode : BaseUnityPlugin
    {
        private void Awake()
        {
            // Run once so the normal settings toggle remains usable.
            Assets.RW.Scripts.Constants.DEBUG_MODE = true;
            Logger.LogInfo("Developer mode enabled for this session.");
        }
    }
}
