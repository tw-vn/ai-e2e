- Feature: Complete checkout flow successfully
  - Background:
    - Given the user is on the `login` page
    - And the user logs in with a valid username `standard_user` and password `secret_sauce`

  - Scenario: Successfully purchase "Sauce Las Fleeece Jacket"
    - When the user adds `Sauce Las Fleeece Jacket` to the cart
    - And the user navigates to the cart page
    - And the user clicks the `checkout` button
    - And the user enters `checkout information`
      | firstName | lastName | zipCode |
      | John      | Doe      | 12345   |
    - Then the checkout `overview` page should be displayed
    - And the product name should be `Sauce Las Fleeece Jacket`
    - And the product `price` should be displayed correctly
    - When the user clicks the `finish` button
    - Then the order confirmation page should be displayed (take screenshot)
    - And the message `Thank you for your order` should be visible 
