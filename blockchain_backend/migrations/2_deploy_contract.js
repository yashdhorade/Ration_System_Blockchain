// const RationSystem = artifacts.require("RationSystem");

// module.exports = function (deployer) {
//   deployer.deploy(RationSystem);
// };

const RationSystem = artifacts.require("RationSystem");
const RationCoin = artifacts.require("RationCoin");
const SecureRation = artifacts.require("SecureRation");

module.exports = function (deployer) {
  // 1. Deploy your original Ration System
  deployer.deploy(RationSystem);
  deployer.deploy(SecureRation);

  // 2. Deploy your new Ration Coin
  // We pass the parameters here: (Initial Supply, Name, Decimals, Symbol)
  deployer.deploy(RationCoin, 10000, "Ration Coin", 0, "RSC");
};
